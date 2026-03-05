// FinanceAI — Constants

export const CATEGORIES = [
    'Food', 'Shopping', 'Transport', 'Travel', 'Bills',
    'Entertainment', 'Health', 'Education', 'Investment',
    'Salary', 'Transfer', 'Rent', 'Groceries', 'Fuel',
    'Insurance', 'EMI', 'Subscription', 'Other',
];

export const ACCOUNT_TYPES = {
    CREDIT_CARD: 'credit_card',
    SAVINGS: 'savings',
    UNKNOWN: 'unknown',
};

export const TRANSACTION_TYPES = {
    INCOME: 'income',
    EXPENSE: 'expense',
};

export const SOURCE_TYPES = {
    PDF: 'pdf',
    CSV: 'csv',
    SMS: 'sms',
    NOTIFICATION: 'notification',
    MANUAL: 'manual',
};

export const PERIOD_FILTERS = [
    { key: 'this_month', label: 'This Month' },
    { key: 'last_month', label: 'Last Month' },
    { key: 'quarter', label: 'Quarter' },
    { key: 'year', label: 'Year' },
    { key: 'all', label: 'All Time' },
];

export const CURRENCY_SYMBOLS = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    AUD: 'A$',
    CAD: 'C$',
    JPY: '¥',
};

export const DATE_FORMATS = {
    'DD/MM/YYYY': 'DD/MM/YYYY',
    'MM/DD/YYYY': 'MM/DD/YYYY',
    'YYYY-MM-DD': 'YYYY-MM-DD',
    'DD-MM-YYYY': 'DD-MM-YYYY',
};

export const DEFAULT_SETTINGS = {
    currency: 'INR',
    dateFormat: 'DD/MM/YYYY',
    isDarkMode: true,
    biometricEnabled: false,
    autoLockTimeout: 30000, // 30 seconds
    notificationsEnabled: true,
    spikeThreshold: 2.0, // 2x normal spending
    budgetAlertThreshold: 0.8, // 80% of budget
    weeklyDigestEnabled: true,
    monthlyReportEnabled: true,
};

// SMS patterns for Indian banks
export const SMS_BANK_PATTERNS = [
    // Amount followed by action words (e.g. Rs 500 debited)
    /(?:rs\.?|inr|₹)\s*([\d,]+\.?\d*).*(?:debited|spent|deducted|withdrawn|declined|sent|paid|credited|received|deposited|refunded|added)/i,
    
    // Action words followed by amount (e.g. Debited Rs 500)
    /(?:debited|spent|paid|withdrawn|txn|purchase|declined|sent|credited|received|refund|cashback|deposited|added|transfer|transaction)\s*(?:of\s*)?(?:rs\.?|inr|₹)\s*([\d,]+\.?\d*)/i,
    
    // Amount followed by transfer mode (e.g. Rs 500 via UPI)
    /(?:rs\.?|inr|₹)\s*([\d,]+\.?\d*).*(?:upi|imps|neft|rtgs|vpa|txn)/i,
    
    // Transfer mode followed by amount (e.g. UPI txn of Rs 500)
    /(?:upi|imps|neft|rtgs|vpa|txn).*(?:rs\.?|inr|₹)\s*([\d,]+\.?\d*)/i,
    
    // Fallback without currency (only if specific verbs directly precede a number with strict decimal)
    /(?:debited|spent|credited|received|paid|sent)\s*(?:by|of|for)?\s*([\d,]+\.\d{2})/i,
];

// No longer strictly validating sender names, we will instead exclude regular phone numbers in smsAgent.js
export const SMS_BANK_SENDERS = [/.*/];

// OTP / promo filter patterns
export const SMS_IGNORE_PATTERNS = [
    /otp|one.time.password|verification.code|security.code/i,
    /offer|discount|deal|cashback.*offer|win|bonus|reward.*points/i,
    /subscribe|unsubscribe|click.here|exclusive/i,
    /download.*app|install|upgrade/i,
];

export const NOTIFICATION_TYPES = {
    SPENDING_SPIKE: 'spending_spike',
    BUDGET_THRESHOLD: 'budget_threshold',
    WEEKLY_DIGEST: 'weekly_digest',
    MONTHLY_REPORT: 'monthly_report',
    UNUSUAL_MERCHANT: 'unusual_merchant',
    BILL_REMINDER: 'bill_reminder',
    SAVINGS_MILESTONE: 'savings_milestone',
};

// Health score thresholds
export const HEALTH_SCORE = {
    EXCELLENT: { min: 80, label: 'Excellent', color: '#00E676' },
    GOOD: { min: 60, label: 'Good', color: '#76FF03' },
    FAIR: { min: 40, label: 'Fair', color: '#FFB300' },
    POOR: { min: 20, label: 'Needs Work', color: '#FF9100' },
    CRITICAL: { min: 0, label: 'Critical', color: '#FF5252' },
};
