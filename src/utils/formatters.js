// FinanceAI — Formatting Utilities

import { CURRENCY_SYMBOLS } from './constants';

/**
 * Format amount with currency symbol and Indian/Western numbering
 */
export function formatCurrency(amount, currency = 'INR') {
    const symbol = CURRENCY_SYMBOLS[currency] || '₹';
    const absAmount = Math.abs(amount || 0);

    let formatted;
    if (currency === 'INR') {
        // Indian numbering: 1,00,000
        formatted = absAmount.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    } else {
        formatted = absAmount.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    }

    return `${amount < 0 ? '-' : ''}${symbol}${formatted}`;
}

/**
 * Format compact currency (e.g., ₹1.2L, ₹50K)
 */
export function formatCompactCurrency(amount, currency = 'INR') {
    const symbol = CURRENCY_SYMBOLS[currency] || '₹';
    const absAmount = Math.abs(amount || 0);

    let formatted;
    if (currency === 'INR') {
        if (absAmount >= 10000000) {
            formatted = `${(absAmount / 10000000).toFixed(1)}Cr`;
        } else if (absAmount >= 100000) {
            formatted = `${(absAmount / 100000).toFixed(1)}L`;
        } else if (absAmount >= 1000) {
            formatted = `${(absAmount / 1000).toFixed(1)}K`;
        } else {
            formatted = absAmount.toFixed(0);
        }
    } else {
        if (absAmount >= 1000000) {
            formatted = `${(absAmount / 1000000).toFixed(1)}M`;
        } else if (absAmount >= 1000) {
            formatted = `${(absAmount / 1000).toFixed(1)}K`;
        } else {
            formatted = absAmount.toFixed(0);
        }
    }

    return `${amount < 0 ? '-' : ''}${symbol}${formatted}`;
}

/**
 * Format date based on user preference
 */
export function formatDate(dateStr, format = 'DD/MM/YYYY') {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;

    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();

    switch (format) {
        case 'DD/MM/YYYY': return `${dd}/${mm}/${yyyy}`;
        case 'MM/DD/YYYY': return `${mm}/${dd}/${yyyy}`;
        case 'YYYY-MM-DD': return `${yyyy}-${mm}-${dd}`;
        case 'DD-MM-YYYY': return `${dd}-${mm}-${yyyy}`;
        default: return `${dd}/${mm}/${yyyy}`;
    }
}

/**
 * Format relative date (e.g., "Today", "Yesterday", "3 days ago")
 */
export function formatRelativeDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
}

/**
 * Format month name (e.g., "Jan 2024")
 */
export function formatMonth(dateStr) {
    const date = new Date(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Format percentage with sign
 */
export function formatPercent(value, decimals = 1) {
    if (value == null || isNaN(value)) return '0%';
    const sign = value > 0 ? '+' : '';
    return `${sign}${value.toFixed(decimals)}%`;
}

/**
 * Format file size
 */
export function formatFileSize(bytes) {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let size = bytes;
    while (size >= 1024 && i < units.length - 1) {
        size /= 1024;
        i++;
    }
    return `${size.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}

/**
 * Truncate text with ellipsis
 */
export function truncate(text, maxLen = 30) {
    if (!text || text.length <= maxLen) return text || '';
    return text.substring(0, maxLen - 3) + '...';
}
