// FinanceAI — CategoryAgent
// Intelligent auto-categorization using keyword matching

import { CATEGORIES } from '../utils/constants';

// Comprehensive keyword mapping for Indian + international merchants
const CATEGORY_KEYWORDS = {
    Food: [
        'swiggy', 'zomato', 'dominos', 'pizza', 'mcdonald', 'kfc', 'burger',
        'restaurant', 'cafe', 'coffee', 'starbucks', 'food', 'eat', 'dine',
        'biryani', 'chicken', 'hotel', 'dhaba', 'bakery', 'ice cream',
        'uber eats', 'dunzo', 'blinkit food', 'noodle', 'subway', 'taco',
        'canteen', 'mess', 'lunch', 'dinner', 'breakfast', 'snack',
    ],
    Groceries: [
        'bigbasket', 'grofers', 'blinkit', 'zepto', 'jiomart', 'dmart',
        'reliance fresh', 'more supermarket', 'spar', 'star bazaar',
        'grocery', 'supermarket', 'kirana', 'vegetable', 'fruit', 'milk',
        'provision', 'general store', 'nature basket', 'walmart', 'costco',
    ],
    Shopping: [
        'amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'snapdeal',
        'nykaa', 'shoppers stop', 'lifestyle', 'westside', 'h&m', 'zara',
        'decathlon', 'croma', 'reliance digital', 'vijay sales',
        'shopping', 'mall', 'purchase', 'buy', 'ebay', 'aliexpress',
        'fashion', 'clothing', 'apparel', 'electronics', 'gadget',
    ],
    Transport: [
        'uber', 'ola', 'rapido', 'auto', 'taxi', 'cab', 'metro',
        'bus', 'train ticket', 'irctc', 'redbus', 'parking',
        'toll', 'fastag', 'rickshaw', 'lyft', 'grab',
    ],
    Fuel: [
        'petrol', 'diesel', 'fuel', 'hp petroleum', 'indian oil', 'bharat petroleum',
        'iocl', 'bpcl', 'hpcl', 'shell', 'gas station', 'filling station',
        'ev charging', 'charge point',
    ],
    Travel: [
        'makemytrip', 'goibibo', 'cleartrip', 'yatra', 'booking.com',
        'airbnb', 'oyo', 'hotel', 'flight', 'airline', 'airport',
        'indigo', 'spicejet', 'air india', 'vistara', 'travel',
        'trip', 'vacation', 'holiday', 'hostel', 'resort',
        'expedia', 'agoda', 'trivago', 'cruise',
    ],
    Bills: [
        'electricity', 'water bill', 'gas bill', 'broadband', 'wifi',
        'internet', 'phone bill', 'mobile recharge', 'dth', 'cable',
        'airtel', 'jio', 'vodafone', 'vi ', 'bsnl', 'act fibernet',
        'municipal', 'society maintenance', 'utility', 'postpaid',
        'tata power', 'adani electricity', 'bescom', 'mseb',
    ],
    Entertainment: [
        'netflix', 'hotstar', 'prime video', 'disney', 'spotify',
        'youtube premium', 'gaana', 'jiosaavn', 'apple music',
        'movie', 'cinema', 'pvr', 'inox', 'multiplex', 'theatre',
        'game', 'playstation', 'xbox', 'steam', 'concert', 'event',
        'bookmyshow', 'paytm insider', 'park', 'amusement',
    ],
    Health: [
        'pharmacy', 'medical', 'hospital', 'doctor', 'clinic',
        'apollo', 'fortis', 'max hospital', 'medplus', 'netmeds',
        'pharmeasy', '1mg', 'healthkart', 'gym', 'fitness',
        'cult.fit', 'yoga', 'lab test', 'diagnostic', 'dental',
        'eye care', 'therapy', 'meditation', 'wellness',
    ],
    Education: [
        'school', 'college', 'university', 'tuition', 'coaching',
        'course', 'udemy', 'coursera', 'unacademy', 'byju',
        'book', 'stationery', 'exam fee', 'library', 'education',
        'skillshare', 'linkedin learning', 'edx', 'training',
    ],
    Insurance: [
        'insurance', 'lic', 'premium', 'policy', 'health insurance',
        'term plan', 'motor insurance', 'car insurance', 'mediclaim',
        'star health', 'icici lombard', 'hdfc ergo', 'bajaj allianz',
        'new india assurance', 'sbi life', 'max life',
    ],
    EMI: [
        'emi', 'loan', 'instalment', 'installment', 'bajaj finserv',
        'home loan', 'car loan', 'personal loan', 'education loan',
        'credit card payment', 'minimum due', 'total due',
        'zestmoney', 'simpl', 'lazypay', 'slice',
    ],
    Rent: [
        'rent', 'landlord', 'house rent', 'flat rent', 'pg ',
        'hostel rent', 'lease', 'accommodation', 'housing',
    ],
    Subscription: [
        'subscription', 'subscribe', 'plan renewal', 'membership',
        'annual plan', 'monthly plan', 'premium plan',
        'apple', 'google one', 'icloud', 'dropbox', 'notion',
        'chatgpt', 'copilot', 'adobe', 'canva',
    ],
    Investment: [
        'mutual fund', 'sip', 'stock', 'share', 'demat',
        'zerodha', 'groww', 'upstox', 'angel one', 'kuvera',
        'investment', 'fd', 'fixed deposit', 'rd', 'recurring deposit',
        'ppf', 'nps', 'gold', 'bond', 'crypto', 'bitcoin',
        'smallcase', 'et money', 'coin', 'dividend',
    ],
    Salary: [
        'salary', 'payroll', 'wages', 'stipend', 'freelance payment',
        'consultancy', 'professional fee', 'honorarium', 'bonus',
        'incentive', 'commission',
    ],
    Transfer: [
        'transfer', 'neft', 'rtgs', 'imps', 'upi', 'sent to',
        'received from', 'self transfer', 'fund transfer',
        'bank transfer', 'wire transfer',
    ],
};

class CategoryAgent {
    /**
     * Categorize a single transaction
     */
    categorize(description, amount = 0, type = null) {
        if (!description) return 'Other';
        const desc = description.toLowerCase().trim();

        // Check each category's keywords
        for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
            for (const keyword of keywords) {
                if (desc.includes(keyword.toLowerCase())) {
                    // If it's income type and matched a non-income category, check if it's a refund
                    if (type === 'income' && !['Salary', 'Investment', 'Transfer'].includes(category)) {
                        // Could be a refund from this category, still tag it
                        return category;
                    }
                    return category;
                }
            }
        }

        // If income and no keyword match, check for salary-like patterns
        if (type === 'income' || amount > 0) {
            if (amount > 15000) return 'Salary';
        }

        return 'Other';
    }

    /**
     * Categorize multiple transactions
     */
    categorizeAll(transactions) {
        return transactions.map(tx => ({
            ...tx,
            category: tx.category && tx.category !== 'Other'
                ? tx.category
                : this.categorize(tx.description, tx.amount, tx.type),
        }));
    }

    /**
     * Get category icon emoji
     */
    getCategoryIcon(category) {
        const icons = {
            Food: '🍔', Groceries: '🛒', Shopping: '🛍️', Transport: '🚗',
            Fuel: '⛽', Travel: '✈️', Bills: '📄', Entertainment: '🎬',
            Health: '💊', Education: '📚', Insurance: '🛡️', EMI: '🏦',
            Rent: '🏠', Subscription: '📱', Investment: '📈', Salary: '💰',
            Transfer: '🔄', Other: '📌',
        };
        return icons[category] || '📌';
    }
}

export default new CategoryAgent();
