// FinanceAI — AccountDetectionAgent
// Detects credit card vs savings account type from headers and transaction patterns

import { ACCOUNT_TYPES } from '../utils/constants';

class AccountDetectionAgent {

    /**
     * Detect account type from CSV headers
     */
    detectFromHeaders(headers) {
        const headerStr = headers.map(h => h.toLowerCase()).join(' ');

        // Credit card indicators
        const ccPatterns = [
            'credit card', 'card number', 'card no', 'statement date',
            'minimum due', 'total due', 'payment due', 'credit limit',
            'available limit', 'reward points', 'cashback',
            'billing date', 'billed amount', 'unbilled',
        ];

        // Savings account indicators
        const savingsPatterns = [
            'balance', 'closing balance', 'opening balance', 'running balance',
            'cheque', 'check', 'account number', 'ifsc',
            'interest', 'savings', 'current account',
        ];

        const ccScore = ccPatterns.filter(p => headerStr.includes(p)).length;
        const savingsScore = savingsPatterns.filter(p => headerStr.includes(p)).length;

        if (ccScore > savingsScore) return ACCOUNT_TYPES.CREDIT_CARD;
        if (savingsScore > ccScore) return ACCOUNT_TYPES.SAVINGS;
        return ACCOUNT_TYPES.UNKNOWN;
    }

    /**
     * Detect account type from transaction patterns
     */
    detectFromTransactions(transactions) {
        if (!transactions || transactions.length === 0) return ACCOUNT_TYPES.UNKNOWN;

        let ccScore = 0;
        let savingsScore = 0;

        for (const tx of transactions) {
            const desc = (tx.description || '').toLowerCase();

            // Credit card patterns in descriptions
            if (/credit card|card payment|statement|minimum due|total due|reward/i.test(desc)) ccScore += 2;
            if (/emi|pos |ecom |online purchase/i.test(desc)) ccScore += 1;

            // Savings patterns in descriptions
            if (/salary|interest credit|fd|rd |neft|rtgs|imps|upi/i.test(desc)) savingsScore += 1;
            if (/atm|cash withdrawal|cheque/i.test(desc)) savingsScore += 2;

            // Transaction pattern analysis
            if (tx.type === 'income' && tx.amount > 10000) savingsScore += 1;
        }

        // Ratio analysis: CC statements are mostly expenses
        const expenseRatio = transactions.filter(t => t.type === 'expense').length / transactions.length;
        if (expenseRatio > 0.85) ccScore += 3;
        if (expenseRatio < 0.7) savingsScore += 2;

        if (ccScore > savingsScore) return ACCOUNT_TYPES.CREDIT_CARD;
        if (savingsScore > ccScore) return ACCOUNT_TYPES.SAVINGS;
        return ACCOUNT_TYPES.UNKNOWN;
    }

    /**
     * Detect from SMS sender
     */
    detectFromSMS(sender, body) {
        const senderLower = (sender || '').toLowerCase();
        const bodyLower = (body || '').toLowerCase();

        if (/credit\s*card|cc\s*\d|card\s*ending/i.test(bodyLower)) {
            return ACCOUNT_TYPES.CREDIT_CARD;
        }
        if (/a\/c|acct|savings|account\s*\*\*|upi/i.test(bodyLower)) {
            return ACCOUNT_TYPES.SAVINGS;
        }

        return ACCOUNT_TYPES.UNKNOWN;
    }
}

export default new AccountDetectionAgent();
