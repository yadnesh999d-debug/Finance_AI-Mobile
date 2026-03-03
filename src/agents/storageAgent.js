// FinanceAI — StorageAgent
// Handles all SQLite CRUD operations for transactions, uploads, settings, budgets

import { getDatabase } from '../services/database';

class StorageAgent {

    // ─── TRANSACTIONS ─────────────────────────────────────────────

    async addTransaction(tx) {
        const db = getDatabase();
        const result = await db.runAsync(
            `INSERT OR IGNORE INTO transactions 
       (date, description, amount, type, category, account_type, source, source_file, fingerprint, merchant, currency, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                tx.date, tx.description, tx.amount, tx.type,
                tx.category || 'Other', tx.account_type || 'unknown',
                tx.source || 'manual', tx.source_file || null,
                tx.fingerprint || null, tx.merchant || null,
                tx.currency || 'INR', tx.notes || null,
            ]
        );
        return result.lastInsertRowId;
    }

    async addTransactions(transactions) {
        const db = getDatabase();
        let inserted = 0;
        let duplicates = 0;

        for (const tx of transactions) {
            try {
                const result = await db.runAsync(
                    `INSERT OR IGNORE INTO transactions 
           (date, description, amount, type, category, account_type, source, source_file, fingerprint, merchant, currency, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        tx.date, tx.description, tx.amount, tx.type,
                        tx.category || 'Other', tx.account_type || 'unknown',
                        tx.source || 'manual', tx.source_file || null,
                        tx.fingerprint || null, tx.merchant || null,
                        tx.currency || 'INR', tx.notes || null,
                    ]
                );
                if (result.changes > 0) inserted++;
                else duplicates++;
            } catch (e) {
                if (e.message?.includes('UNIQUE')) duplicates++;
                else console.warn('[StorageAgent] Insert error:', e.message);
            }
        }

        return { inserted, duplicates };
    }

    async getTransactions(filters = {}) {
        const db = getDatabase();
        let query = 'SELECT * FROM transactions WHERE 1=1';
        const params = [];

        if (filters.startDate) {
            query += ' AND date >= ?';
            params.push(filters.startDate);
        }
        if (filters.endDate) {
            query += ' AND date <= ?';
            params.push(filters.endDate);
        }
        if (filters.category) {
            query += ' AND category = ?';
            params.push(filters.category);
        }
        if (filters.type) {
            query += ' AND type = ?';
            params.push(filters.type);
        }
        if (filters.accountType && filters.accountType !== 'all') {
            query += ' AND account_type = ?';
            params.push(filters.accountType);
        }
        if (filters.source) {
            query += ' AND source = ?';
            params.push(filters.source);
        }
        if (filters.search) {
            query += ' AND (description LIKE ? OR merchant LIKE ?)';
            params.push(`%${filters.search}%`, `%${filters.search}%`);
        }
        if (filters.minAmount != null) {
            query += ' AND ABS(amount) >= ?';
            params.push(filters.minAmount);
        }
        if (filters.maxAmount != null) {
            query += ' AND ABS(amount) <= ?';
            params.push(filters.maxAmount);
        }

        query += ' ORDER BY date DESC, id DESC';

        if (filters.limit) {
            query += ' LIMIT ?';
            params.push(filters.limit);
        }
        if (filters.offset) {
            query += ' OFFSET ?';
            params.push(filters.offset);
        }

        return await db.getAllAsync(query, params);
    }

    async getTransactionCount(filters = {}) {
        const db = getDatabase();
        let query = 'SELECT COUNT(*) as count FROM transactions WHERE 1=1';
        const params = [];

        if (filters.startDate) {
            query += ' AND date >= ?';
            params.push(filters.startDate);
        }
        if (filters.endDate) {
            query += ' AND date <= ?';
            params.push(filters.endDate);
        }
        if (filters.accountType && filters.accountType !== 'all') {
            query += ' AND account_type = ?';
            params.push(filters.accountType);
        }

        const result = await db.getFirstAsync(query, params);
        return result?.count || 0;
    }

    async deleteTransaction(id) {
        const db = getDatabase();
        await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
    }

    async updateTransactionCategory(id, category) {
        const db = getDatabase();
        await db.runAsync(
            'UPDATE transactions SET category = ?, updated_at = datetime("now") WHERE id = ?',
            [category, id]
        );
    }

    // ─── AGGREGATIONS ─────────────────────────────────────────────

    async getSpendingSummary(filters = {}) {
        const db = getDatabase();
        let whereClause = '1=1';
        const params = [];

        if (filters.startDate) { whereClause += ' AND date >= ?'; params.push(filters.startDate); }
        if (filters.endDate) { whereClause += ' AND date <= ?'; params.push(filters.endDate); }
        if (filters.accountType && filters.accountType !== 'all') {
            whereClause += ' AND account_type = ?'; params.push(filters.accountType);
        }

        const result = await db.getFirstAsync(`
      SELECT 
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) as totalIncome,
        COALESCE(SUM(CASE WHEN type='expense' THEN ABS(amount) ELSE 0 END), 0) as totalExpense,
        COUNT(*) as transactionCount,
        COALESCE(AVG(CASE WHEN type='expense' THEN ABS(amount) END), 0) as avgExpense
      FROM transactions WHERE ${whereClause}
    `, params);

        return result;
    }

    async getCategoryBreakdown(filters = {}) {
        const db = getDatabase();
        let whereClause = "type = 'expense'";
        const params = [];

        if (filters.startDate) { whereClause += ' AND date >= ?'; params.push(filters.startDate); }
        if (filters.endDate) { whereClause += ' AND date <= ?'; params.push(filters.endDate); }
        if (filters.accountType && filters.accountType !== 'all') {
            whereClause += ' AND account_type = ?'; params.push(filters.accountType);
        }

        return await db.getAllAsync(`
      SELECT category, SUM(ABS(amount)) as total, COUNT(*) as count
      FROM transactions WHERE ${whereClause}
      GROUP BY category ORDER BY total DESC
    `, params);
    }

    async getMonthlyTotals(months = 12) {
        const db = getDatabase();
        return await db.getAllAsync(`
      SELECT 
        strftime('%Y-%m', date) as month,
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type='expense' THEN ABS(amount) ELSE 0 END), 0) as expense,
        COUNT(*) as count
      FROM transactions
      GROUP BY strftime('%Y-%m', date)
      ORDER BY month DESC
      LIMIT ?
    `, [months]);
    }

    async getTopMerchants(limit = 10, filters = {}) {
        const db = getDatabase();
        let whereClause = "type = 'expense' AND merchant IS NOT NULL AND merchant != ''";
        const params = [];

        if (filters.startDate) { whereClause += ' AND date >= ?'; params.push(filters.startDate); }
        if (filters.endDate) { whereClause += ' AND date <= ?'; params.push(filters.endDate); }

        params.push(limit);

        return await db.getAllAsync(`
      SELECT merchant, SUM(ABS(amount)) as total, COUNT(*) as count
      FROM transactions WHERE ${whereClause}
      GROUP BY merchant ORDER BY total DESC LIMIT ?
    `, params);
    }

    // ─── UPLOADS ──────────────────────────────────────────────────

    async addUpload(upload) {
        const db = getDatabase();
        const result = await db.runAsync(
            `INSERT OR IGNORE INTO uploads 
       (filename, file_type, file_size, file_hash, transaction_count, duplicate_count, account_type, status, error_message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                upload.filename, upload.file_type, upload.file_size || 0,
                upload.file_hash || null, upload.transaction_count || 0,
                upload.duplicate_count || 0, upload.account_type || 'unknown',
                upload.status || 'completed', upload.error_message || null,
            ]
        );
        return result.lastInsertRowId;
    }

    async getUploads() {
        const db = getDatabase();
        return await db.getAllAsync('SELECT * FROM uploads ORDER BY created_at DESC');
    }

    async deleteUpload(id) {
        const db = getDatabase();
        const upload = await db.getFirstAsync('SELECT filename FROM uploads WHERE id = ?', [id]);
        if (upload) {
            await db.runAsync('DELETE FROM transactions WHERE source_file = ?', [upload.filename]);
            await db.runAsync('DELETE FROM uploads WHERE id = ?', [id]);
        }
    }

    async checkFileExists(fileHash) {
        const db = getDatabase();
        const result = await db.getFirstAsync(
            'SELECT id FROM uploads WHERE file_hash = ?', [fileHash]
        );
        return !!result;
    }

    // ─── SETTINGS ─────────────────────────────────────────────────

    async getSetting(key) {
        const db = getDatabase();
        const result = await db.getFirstAsync(
            'SELECT value FROM settings WHERE key = ?', [key]
        );
        return result?.value ?? null;
    }

    async setSetting(key, value) {
        const db = getDatabase();
        await db.runAsync(
            `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
            [key, String(value)]
        );
    }

    async getAllSettings() {
        const db = getDatabase();
        const rows = await db.getAllAsync('SELECT key, value FROM settings');
        const settings = {};
        rows.forEach(r => { settings[r.key] = r.value; });
        return settings;
    }

    // ─── BUDGETS ──────────────────────────────────────────────────

    async setBudget(category, monthlyLimit) {
        const db = getDatabase();
        await db.runAsync(
            `INSERT INTO budgets (category, monthly_limit, updated_at) VALUES (?, ?, datetime('now'))
       ON CONFLICT(category) DO UPDATE SET monthly_limit = excluded.monthly_limit, updated_at = excluded.updated_at`,
            [category, monthlyLimit]
        );
    }

    async getBudgets() {
        const db = getDatabase();
        return await db.getAllAsync('SELECT * FROM budgets ORDER BY category');
    }

    async deleteBudget(category) {
        const db = getDatabase();
        await db.runAsync('DELETE FROM budgets WHERE category = ?', [category]);
    }

    // ─── DATA MANAGEMENT ─────────────────────────────────────────

    async getStorageStats() {
        const db = getDatabase();
        const txCount = await db.getFirstAsync('SELECT COUNT(*) as count FROM transactions');
        const uploadCount = await db.getFirstAsync('SELECT COUNT(*) as count FROM uploads');
        const categories = await db.getAllAsync('SELECT DISTINCT category FROM transactions');
        const dateRange = await db.getFirstAsync(
            'SELECT MIN(date) as earliest, MAX(date) as latest FROM transactions'
        );

        return {
            transactionCount: txCount?.count || 0,
            uploadCount: uploadCount?.count || 0,
            categoryCount: categories?.length || 0,
            dateRange: dateRange || { earliest: null, latest: null },
        };
    }

    async purgeAll() {
        const db = getDatabase();
        await db.execAsync(`
      DELETE FROM transactions;
      DELETE FROM uploads;
      DELETE FROM monthly_trends;
      DELETE FROM notification_log;
      DELETE FROM budgets;
    `);
        console.log('[StorageAgent] All data purged');
    }

    async deleteBySource(source) {
        const db = getDatabase();
        await db.runAsync('DELETE FROM transactions WHERE source = ?', [source]);
    }
}

export default new StorageAgent();
