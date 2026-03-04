// FinanceAI — SMSAgent (Android Only)
// Reads bank SMS using Android's native ContentResolver via Expo modules
// Falls back gracefully on iOS or when permissions are denied

import { Platform, PermissionsAndroid, NativeModules } from 'react-native';
import { SMS_BANK_PATTERNS, SMS_IGNORE_PATTERNS, SMS_BANK_SENDERS } from '../utils/constants';
import categoryAgent from './categoryAgent';
import accountDetectionAgent from './accountDetectionAgent';

class SMSAgent {

    /**
     * Check if SMS reading is available (Android only)
     */
    isAvailable() {
        return Platform.OS === 'android';
    }

    /**
     * Request SMS permission on Android
     */
    async requestPermission() {
        if (!this.isAvailable()) return false;

        try {
            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.READ_SMS,
                {
                    title: 'SMS Permission',
                    message: 'FinanceAI needs to read your bank SMS to automatically track transactions. All data stays on your device.',
                    buttonPositive: 'Allow',
                    buttonNegative: 'Deny',
                }
            );
            return granted === PermissionsAndroid.RESULTS.GRANTED;
        } catch (err) {
            console.warn('[SMSAgent] Permission error:', err);
            return false;
        }
    }

    /**
     * Read and parse bank SMS messages
     * Uses Android ContentResolver via NativeModules (custom Expo module)
     * Falls back to empty array if module is not available
     */
    async readBankSMS(since = null) {
        if (!this.isAvailable()) return [];

        try {
            // Fix: Most RN libraries don't have a .default when require'd
            const SmsLib = require('react-native-get-sms-android');
            const SmsAndroid = SmsLib.default || SmsLib;

            if (!SmsAndroid || typeof SmsAndroid.list !== 'function') {
                throw new Error('Native SMS module not properly linked or initialized.');
            }

            return new Promise((resolve, reject) => {
                const filter = {
                    box: 'inbox',
                    minDate: since ? new Date(since).getTime() : Date.now() - (90 * 24 * 60 * 60 * 1000), // Last 90 days
                    maxDate: Date.now(),
                };

                SmsAndroid.list(
                    JSON.stringify(filter),
                    (fail) => {
                        console.warn('[SMSAgent] Failed to read SMS:', fail);
                        reject(new Error(fail));
                    },
                    (count, smsList) => {
                        try {
                            const messages = JSON.parse(smsList);
                            const bankMessages = this._filterBankMessages(messages);
                            const transactions = this._extractTransactions(bankMessages);
                            resolve(transactions);
                        } catch (e) {
                            console.warn('[SMSAgent] Parse error:', e);
                            reject(e);
                        }
                    }
                );
            });
        } catch (error) {
            console.warn('[SMSAgent] Sync logic fail:', error.message);
            throw error; // Let the screen handle the specific error
        }
    }

    /**
     * Filter only bank transaction SMS (remove OTP, promo, etc.)
     */
    _filterBankMessages(messages) {
        return messages.filter(msg => {
            const sender = msg.address || '';
            const body = msg.body || '';

            // Check if sender is a bank
            const isBankSender = SMS_BANK_SENDERS.some(pattern => pattern.test(sender));
            if (!isBankSender) return false;

            // Check if it's an OTP/promo message
            const isIgnored = SMS_IGNORE_PATTERNS.some(pattern => pattern.test(body));
            if (isIgnored) return false;

            // Must contain amount pattern
            const hasAmount = SMS_BANK_PATTERNS.some(pattern => pattern.test(body));
            return hasAmount;
        });
    }

    /**
     * Extract transaction data from bank SMS
     */
    _extractTransactions(messages) {
        const transactions = [];

        for (const msg of messages) {
            const tx = this._parseSMS(msg);
            if (tx) transactions.push(tx);
        }

        return categoryAgent.categorizeAll(transactions);
    }

    _parseSMS(msg) {
        const body = msg.body || '';
        const sender = msg.address || '';
        const date = msg.date ? new Date(parseInt(msg.date)) : new Date();

        // Extract amount
        let amount = 0;
        let type = 'expense';

        for (const pattern of SMS_BANK_PATTERNS) {
            const match = body.match(pattern);
            if (match) {
                amount = parseFloat(match[1].replace(/,/g, ''));

                // Determine type from context
                if (/credited|received|refund|cashback|deposited/i.test(body)) {
                    type = 'income';
                } else {
                    type = 'expense';
                }
                break;
            }
        }

        if (amount <= 0 || amount > 10000000) return null; // Sanity check

        // Extract description/merchant
        const merchantMatch = body.match(/(?:at|to|from|for)\s+([^.]+?)(?:\s+on|\s+ref|\s+upi|\.\s)/i);
        const merchant = merchantMatch ? merchantMatch[1].trim() : null;

        // Detect account type
        const accountType = accountDetectionAgent.detectFromSMS(sender, body);

        // Generate fingerprint
        const dateStr = date.toISOString().split('T')[0];
        const fpKey = `${dateStr}|${amount.toFixed(2)}|${sender}`;
        let hash = 0;
        for (let i = 0; i < fpKey.length; i++) {
            hash = ((hash << 5) - hash) + fpKey.charCodeAt(i);
            hash = hash & hash;
        }
        const fingerprint = `sms_${Math.abs(hash).toString(36)}`;

        return {
            date: dateStr,
            description: merchant || this._cleanSMSBody(body),
            amount,
            type,
            category: 'Other',
            account_type: accountType,
            source: 'sms',
            source_file: `SMS:${sender}`,
            fingerprint,
            merchant,
        };
    }

    _cleanSMSBody(body) {
        // Remove common SMS noise
        return body
            .replace(/https?:\/\/\S+/g, '') // Remove URLs
            .replace(/Ref\s*No[\.:]\s*\d+/gi, '') // Remove reference numbers
            .replace(/UPI\s*Ref[\.:]\s*\d+/gi, '')
            .replace(/Avl\s*Bal[\.:]\s*[\d,.]+/gi, '') // Remove balance info
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 100);
    }
}

export default new SMSAgent();
