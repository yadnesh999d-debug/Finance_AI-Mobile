// FinanceAI — ParseAgent
// Handles PDF and CSV bank statement parsing for multiple bank formats

import Papa from 'papaparse';
import * as FileSystem from 'expo-file-system';
import categoryAgent from './categoryAgent';
import accountDetectionAgent from './accountDetectionAgent';

class ParseAgent {

    // ─── CSV PARSING ──────────────────────────────────────────────

    async parseCSV(fileUri, filename) {
        try {
            const content = await FileSystem.readAsStringAsync(fileUri);

            return new Promise((resolve, reject) => {
                Papa.parse(content, {
                    header: true,
                    skipEmptyLines: true,
                    transformHeader: (h) => h.trim().toLowerCase(),
                    complete: (results) => {
                        try {
                            const transactions = this._processCSVRows(results.data, filename);
                            resolve({
                                transactions,
                                rowCount: results.data.length,
                                errors: results.errors,
                            });
                        } catch (e) {
                            reject(e);
                        }
                    },
                    error: (error) => reject(error),
                });
            });
        } catch (error) {
            throw new Error(`CSV parsing failed: ${error.message}`);
        }
    }

    _processCSVRows(rows, filename) {
        if (!rows || rows.length === 0) return [];

        const headers = Object.keys(rows[0]);
        const columnMap = this._detectColumns(headers);
        const accountType = accountDetectionAgent.detectFromHeaders(headers);

        const transactions = [];

        for (const row of rows) {
            try {
                const tx = this._extractTransaction(row, columnMap, accountType, filename);
                if (tx) transactions.push(tx);
            } catch (e) {
                console.warn('[ParseAgent] Row parse error:', e.message);
            }
        }

        // Categorize all transactions
        return categoryAgent.categorizeAll(transactions);
    }

    _detectColumns(headers) {
        const map = { date: null, description: null, amount: null, debit: null, credit: null };

        const datePatterns = ['date', 'txn date', 'transaction date', 'value date', 'posting date', 'trans date'];
        const descPatterns = ['description', 'narration', 'particulars', 'details', 'transaction details', 'remark', 'remarks', 'memo'];
        const amountPatterns = ['amount', 'txn amount', 'transaction amount'];
        const debitPatterns = ['debit', 'withdrawal', 'dr', 'debit amount', 'withdrawals'];
        const creditPatterns = ['credit', 'deposit', 'cr', 'credit amount', 'deposits'];

        for (const h of headers) {
            const hl = h.toLowerCase().trim();
            if (!map.date && datePatterns.some(p => hl.includes(p))) map.date = h;
            if (!map.description && descPatterns.some(p => hl.includes(p))) map.description = h;
            if (!map.amount && amountPatterns.some(p => hl === p)) map.amount = h;
            if (!map.debit && debitPatterns.some(p => hl.includes(p))) map.debit = h;
            if (!map.credit && creditPatterns.some(p => hl.includes(p))) map.credit = h;
        }

        // Fallback: first column is often date
        if (!map.date && headers.length > 0) map.date = headers[0];
        if (!map.description) {
            const descCol = headers.find(h => !([map.date, map.amount, map.debit, map.credit].includes(h)));
            if (descCol) map.description = descCol;
        }

        return map;
    }

    _extractTransaction(row, columnMap, accountType, filename) {
        // Extract date
        let dateStr = row[columnMap.date];
        if (!dateStr) return null;
        const date = this._parseDate(dateStr.trim());
        if (!date) return null;

        // Extract description
        const description = row[columnMap.description]?.trim() || '';
        if (!description) return null;

        // Extract amount
        let amount = 0;
        let type = 'expense';

        if (columnMap.debit && columnMap.credit) {
            // Separate debit/credit columns
            const debitVal = this._parseAmount(row[columnMap.debit]);
            const creditVal = this._parseAmount(row[columnMap.credit]);

            if (creditVal > 0) {
                amount = creditVal;
                type = 'income';
            } else if (debitVal > 0) {
                amount = debitVal;
                type = 'expense';
            } else {
                return null; // No amount
            }
        } else if (columnMap.amount) {
            amount = this._parseAmount(row[columnMap.amount]);
            if (amount === 0) return null;

            // Negative values are usually expenses
            if (amount < 0) {
                type = 'expense';
                amount = Math.abs(amount);
            } else {
                type = 'income';
            }
        } else {
            return null;
        }

        // Sanity check - amounts over 100 crore are likely parsing errors
        if (amount > 1000000000) return null;

        // Generate fingerprint for dedup
        const fingerprint = this._generateFingerprint(date, description, amount);

        return {
            date,
            description,
            amount,
            type,
            account_type: accountType,
            source: 'csv',
            source_file: filename,
            fingerprint,
            merchant: this._extractMerchant(description),
        };
    }

    // ─── PDF PARSING ──────────────────────────────────────────────

    async parsePDF(fileUri, filename, password = null) {
        try {
            // Read PDF as base64
            const base64 = await FileSystem.readAsStringAsync(fileUri, {
                encoding: FileSystem.EncodingType.Base64,
            });

            // For PDF parsing in React Native, we extract text using a simpler approach
            // since pdfjs-dist doesn't work well in RN. We'll use regex-based extraction
            // on the raw PDF content for common bank statement patterns.
            const textContent = this._extractTextFromPDFBase64(base64);
            const transactions = this._parsePDFText(textContent, filename);

            return {
                transactions: categoryAgent.categorizeAll(transactions),
                rowCount: transactions.length,
                errors: [],
            };
        } catch (error) {
            throw new Error(`PDF parsing failed: ${error.message}`);
        }
    }

    _extractTextFromPDFBase64(base64) {
        // Decode base64 to binary string and extract readable text
        try {
            const binary = atob(base64);
            let text = '';

            // Extract text between BT and ET markers (PDF text objects)
            const textMatches = binary.match(/BT[\s\S]*?ET/g) || [];
            for (const block of textMatches) {
                // Extract text from Tj, TJ operators
                const tjMatches = block.match(/\(([^)]*)\)\s*Tj/g) || [];
                for (const tj of tjMatches) {
                    const content = tj.match(/\(([^)]*)\)/);
                    if (content) text += content[1] + ' ';
                }
            }

            // Also try stream-based extraction
            const streamMatches = binary.match(/stream[\s\S]*?endstream/g) || [];
            for (const stream of streamMatches) {
                const readable = stream.replace(/[^\x20-\x7E\n\r]/g, ' ');
                if (readable.length > 10) text += readable + '\n';
            }

            return text;
        } catch (e) {
            console.warn('[ParseAgent] PDF text extraction limited:', e.message);
            return '';
        }
    }

    _parsePDFText(text, filename) {
        if (!text || text.length < 20) return [];

        const transactions = [];
        const lines = text.split('\n').filter(l => l.trim());

        // Pattern: Date + Description + Amount
        const txnPattern = /(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})\s+(.+?)\s+([\d,]+\.\d{2})\s*(Dr|Cr|DR|CR)?/;

        for (const line of lines) {
            const match = line.match(txnPattern);
            if (match) {
                const date = this._parseDate(match[1]);
                if (!date) continue;

                const description = match[2].trim();
                const amount = this._parseAmount(match[3]);
                if (amount === 0 || amount > 1000000000) continue;

                const drCr = match[4]?.toUpperCase();
                const type = drCr === 'CR' ? 'income' : 'expense';

                transactions.push({
                    date,
                    description,
                    amount,
                    type,
                    account_type: 'unknown',
                    source: 'pdf',
                    source_file: filename,
                    fingerprint: this._generateFingerprint(date, description, amount),
                    merchant: this._extractMerchant(description),
                });
            }
        }

        return transactions;
    }

    // ─── UTILITIES ────────────────────────────────────────────────

    _parseDate(dateStr) {
        if (!dateStr) return null;
        const cleaned = dateStr.trim();

        // Try multiple date formats
        const patterns = [
            // DD/MM/YYYY or DD-MM-YYYY
            /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/,
            // DD/MM/YY or DD-MM-YY
            /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})$/,
            // YYYY-MM-DD (ISO)
            /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
            // MM/DD/YYYY
            /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/,
        ];

        // Try DD/MM/YYYY first (most common in India)
        let match = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
        if (match) {
            const [, d, m, y] = match;
            const day = parseInt(d), month = parseInt(m);
            if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
                return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            }
        }

        // Try DD/MM/YY
        match = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})$/);
        if (match) {
            const [, d, m, y] = match;
            const year = parseInt(y) > 50 ? 1900 + parseInt(y) : 2000 + parseInt(y);
            return `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        }

        // Try ISO format YYYY-MM-DD
        match = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (match) {
            return `${match[1]}-${String(match[2]).padStart(2, '0')}-${String(match[3]).padStart(2, '0')}`;
        }

        // Try natural language dates
        const date = new Date(cleaned);
        if (!isNaN(date.getTime())) {
            return date.toISOString().split('T')[0];
        }

        return null;
    }

    _parseAmount(value) {
        if (value == null || value === '') return 0;
        const cleaned = String(value).replace(/[₹$€£,\s]/g, '').trim();
        if (!cleaned || cleaned === '-') return 0;
        const num = parseFloat(cleaned);
        return isNaN(num) ? 0 : num;
    }

    _generateFingerprint(date, description, amount) {
        const key = `${date}|${description.toLowerCase().substring(0, 50)}|${Math.abs(amount).toFixed(2)}`;
        // Simple hash
        let hash = 0;
        for (let i = 0; i < key.length; i++) {
            const char = key.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit int
        }
        return `fp_${Math.abs(hash).toString(36)}`;
    }

    _extractMerchant(description) {
        if (!description) return null;
        // Try to extract merchant from UPI format: UPI-MERCHANT-REFNO
        const upiMatch = description.match(/upi[-\/]([^-\/]+)/i);
        if (upiMatch) return upiMatch[1].trim();

        // Try POS format: POS MERCHANT CITY
        const posMatch = description.match(/pos\s+(.+?)(?:\s+\w{2,3}\s*$)/i);
        if (posMatch) return posMatch[1].trim();

        // Return first meaningful words
        const words = description.split(/\s+/).filter(w => w.length > 2);
        return words.slice(0, 3).join(' ') || null;
    }

    /**
     * Generate file hash for duplicate file detection
     */
    async generateFileHash(fileUri) {
        try {
            const content = await FileSystem.readAsStringAsync(fileUri, {
                encoding: FileSystem.EncodingType.Base64,
            });
            // Simple hash of first 1000 chars + length
            const sample = content.substring(0, 1000) + content.length;
            let hash = 0;
            for (let i = 0; i < sample.length; i++) {
                hash = ((hash << 5) - hash) + sample.charCodeAt(i);
                hash = hash & hash;
            }
            return `fh_${Math.abs(hash).toString(36)}`;
        } catch {
            return null;
        }
    }
}

export default new ParseAgent();
