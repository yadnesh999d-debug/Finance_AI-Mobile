// FinanceAI — On-Device LLM Service
// When a GGUF model is available, uses llama.rn for fully private, offline AI chat
// Otherwise provides intelligent rule-based financial analysis

import storageAgent from '../agents/storageAgent';
import analyticsAgent from '../agents/analyticsAgent';
import { formatCurrency } from '../utils/formatters';

class LLMService {
    constructor() {
        this._context = null;
        this._isLoading = false;
        this._isReady = false;
    }

    async initialize(modelPath) {
        if (this._isLoading || this._isReady) return;
        this._isLoading = true;
        try {
            // Dynamic require — only works if llama.rn is installed
            const llamaModule = require('llama.rn');
            if (llamaModule && llamaModule.initLlama) {
                this._context = await llamaModule.initLlama({
                    model: modelPath, n_ctx: 2048, n_batch: 512, n_threads: 4,
                    use_mlock: true, use_mmap: true,
                });
                this._isReady = true;
                console.log('[LLMService] On-device model loaded');
            }
        } catch (e) {
            console.log('[LLMService] llama.rn not installed, using rule-based engine');
            this._isReady = false;
        } finally {
            this._isLoading = false;
        }
    }

    get isReady() { return this._isReady; }
    get isLoading() { return this._isLoading; }

    async chat(userMessage) {
        const context = await this._buildFinancialContext();
        if (this._isReady && this._context) {
            return await this._chatWithLLM(userMessage, context);
        }
        return this._chatRuleBased(userMessage, context);
    }

    async _chatWithLLM(userMessage, context) {
        const systemPrompt = `You are FinanceAI, a private financial assistant running on-device. Be concise, use actual numbers with the rupee symbol.\n\nUser financial data:\n${context.text}`;
        try {
            const result = await this._context.completion({
                prompt: `[INST] ${systemPrompt}\n\nUser: ${userMessage} [/INST]`,
                n_predict: 512, temperature: 0.7, top_p: 0.9, stop: ['</s>', '[INST]'],
            });
            return result.text?.trim() || 'I could not generate a response. Please try again.';
        } catch (e) {
            return this._chatRuleBased(userMessage, context);
        }
    }

    _chatRuleBased(userMessage, context) {
        const msg = userMessage.toLowerCase();
        const data = context.parsed || {};

        // 1. Merchant & Top Spending Analysis
        if (msg.includes('merchant') || msg.includes('who') || msg.includes('pay') ||
            msg.includes('shop') || msg.includes('most') || msg.includes('highest') ||
            msg.includes('where')) {

            if (data.topMerchants?.length) {
                let response = `**Top Merchants (Highest Spending)**\n\nYou've spent the most with these merchants:`;
                data.topMerchants.slice(0, 5).forEach((m, i) => {
                    response += `\n${i + 1}. **${m.merchant}**: ${formatCurrency(m.total)} (${m.count} visits)`;
                });
                return response;
            }
            if (data.topCategories?.length) {
                let response = `**Highest Spending Categories**\n\nYour top categories are:`;
                data.topCategories.slice(0, 3).forEach((c, i) => {
                    response += `\n${i + 1}. **${c.category}**: ${formatCurrency(c.total)}`;
                });
                return response;
            }
            return "I don't have enough data on your merchants yet. Try syncing more SMS or uploading statements!";
        }

        // 2. Forecasting
        if (msg.includes('forecast') || msg.includes('future') || msg.includes('next month') || msg.includes('predict')) {
            const forecast = data.forecast || {};
            if (forecast.nextMonthExpense) {
                return `**Spending Forecast**\n\nBased on your history, I predict you will spend approximately **${formatCurrency(forecast.nextMonthExpense)}** next month.\n\nConfidence: ${forecast.confidence || 'Medium'}\nInsight: ${forecast.trend === 'up' ? '📈 Your spending is trending upwards.' : '📉 Your spending is trending downwards or stable.'}`;
            }
            return "I need at least 2-3 months of data to generate an accurate forecast for you.";
        }

        // 3. Trends (Spending up or down?)
        if (msg.includes('trend') || msg.includes('up') || msg.includes('down') || msg.includes('compare')) {
            const monthly = data.monthlyTotals || [];
            if (monthly.length >= 2) {
                const current = monthly[0].expense || 0;
                const last = monthly[1].expense || 0;
                const diff = current - last;
                const pct = last > 0 ? ((diff / last) * 100).toFixed(0) : 0;
                const direction = diff > 0 ? 'up 📈' : 'down 📉';
                return `**Monthly Trend Analysis**\n\nThis Month: ${formatCurrency(current)}\nLast Month: ${formatCurrency(last)}\n\nYour spending is **${direction}** by ${Math.abs(pct)}% compared to last month.`;
            }
        }

        // Spending summary (Original logic)
        if (msg.includes('spend') || msg.includes('spent') || msg.includes('expense') || msg.includes('how much')) {
            const total = data.totalExpense || 0;
            const avg = data.avgExpense || 0;
            const count = data.transactionCount || 0;

            let response = `**Spending Summary**\n\nTotal Spending: ${formatCurrency(total)}\nTransactions: ${count}\nAverage per Transaction: ${formatCurrency(avg)}`;

            if (msg.includes('last month') || msg.includes('previous month')) {
                const monthly = data.monthlyTotals || [];
                if (monthly.length >= 2) {
                    const last = monthly[1];
                    return `**Last Month's Spending**\n\nIn your previous month, you spent **${formatCurrency(last.expense || 0)}** across ${last.count || 0} transactions.`;
                }
            }

            if (data.topCategories?.length) {
                response += '\n\n**Top Categories:**';
                data.topCategories.slice(0, 5).forEach((c, i) => {
                    response += `\n${i + 1}. ${c.category}: ${formatCurrency(c.total)} (${c.count} txns)`;
                });
            }
            return response;
        }

        // Income (Original logic)
        if (msg.includes('income') || msg.includes('earn') || msg.includes('salary')) {
            const income = data.totalIncome || 0;
            const savings = (data.totalIncome || 0) - (data.totalExpense || 0);
            const rate = data.totalIncome > 0 ? ((savings / data.totalIncome) * 100).toFixed(1) : 0;
            return `**Income Summary**\n\nTotal Income: ${formatCurrency(income)}\nNet Savings: ${formatCurrency(savings)}\nSavings Rate: ${rate}%`;
        }

        // Savings (Original logic)
        if (msg.includes('save') || msg.includes('saving')) {
            const savings = (data.totalIncome || 0) - (data.totalExpense || 0);
            const rate = data.totalIncome > 0 ? ((savings / data.totalIncome) * 100) : 0;
            let advice = '';
            if (rate < 10) advice = '\n\n💡 **Tip:** Your savings rate is below 10%. Consider reviewing your top spending categories for potential cuts.';
            else if (rate < 20) advice = '\n\n💡 **Tip:** You\'re saving okay, but aim for 20%+ to build a stronger safety net.';
            else advice = '\n\n🎉 **Great job!** Your savings rate is healthy. Consider investing the surplus.';
            return `**Savings Analysis**\n\nNet Savings: ${formatCurrency(savings)}\nSavings Rate: ${rate.toFixed(1)}%${advice}`;
        }

        // Category specific (Original logic)
        if (msg.includes('food') || msg.includes('grocery') || msg.includes('shopping') || msg.includes('travel') || msg.includes('entertainment') || msg.includes('health') || msg.includes('bills')) {
            const category = data.topCategories?.find(c =>
                msg.includes(c.category.toLowerCase())
            );
            if (category) {
                const pct = data.totalExpense > 0 ? ((category.total / data.totalExpense) * 100).toFixed(1) : 0;
                return `**${category.category} Spending**\n\nTotal: ${formatCurrency(category.total)}\nTransactions: ${category.count}\n% of Total Spending: ${pct}%`;
            }
        }

        // Health score (Original logic)
        if (msg.includes('health') || msg.includes('score') || msg.includes('status')) {
            const score = data.healthScore || {};
            return `**Financial Health Score: ${score.score || 0}/100** (${score.label || 'N/A'})\n\n${Object.values(score.breakdown || {}).join('\n')}`;
        }

        // Tips (Original logic)
        if (msg.includes('tip') || msg.includes('advice') || msg.includes('suggest') || msg.includes('help')) {
            return this._generateTips(data);
        }

        // Default
        return `I can help you analyze your finances! Try asking:\n\n• "What's my spending forecast?"\n• "Who are my top merchants?"\n• "Is my spending up or down?"\n• "How much did I spend on Food?"\n• "What's my savings rate?"`;
    }

    _generateTips(data) {
        const tips = ['**💡 Personalized Financial Tips**\n'];
        const rate = data.totalIncome > 0 ? ((data.totalIncome - data.totalExpense) / data.totalIncome * 100) : 0;

        if (rate < 20) tips.push('• Aim to save at least 20% of your income — automate a monthly SIP.');
        if (data.topCategories?.[0]) {
            const top = data.topCategories[0];
            const pct = data.totalExpense > 0 ? (top.total / data.totalExpense * 100).toFixed(0) : 0;
            if (pct > 30) tips.push(`• ${top.category} is ${pct}% of spending — look for alternatives or set a budget.`);
        }
        tips.push('• Track subscriptions — many people forget recurring charges.');
        tips.push('• Build an emergency fund covering 6 months of basic expenses.');
        tips.push('• Use the 50/30/20 rule: 50% for needs, 30% for wants, 20% for savings.');

        return tips.join('\n');
    }

    async _buildFinancialContext() {
        try {
            const summary = await storageAgent.getSpendingSummary();
            const categories = await storageAgent.getCategoryBreakdown();
            const healthScore = await analyticsAgent.computeHealthScore();
            const monthly = await storageAgent.getMonthlyTotals(6);
            const merchants = await storageAgent.getTopMerchants(10);
            const forecast = await analyticsAgent.generateForecast();

            const parsed = {
                totalIncome: summary.totalIncome, totalExpense: summary.totalExpense,
                transactionCount: summary.transactionCount, avgExpense: summary.avgExpense,
                topCategories: categories, healthScore, monthlyTotals: monthly,
                topMerchants: merchants, forecast
            };

            const text = `Income: ${formatCurrency(summary.totalIncome)} | Expenses: ${formatCurrency(summary.totalExpense)} | Transactions: ${summary.transactionCount}\nTop categories: ${categories.slice(0, 5).map(c => `${c.category}(${formatCurrency(c.total)})`).join(', ')}\nTop Merchants: ${merchants.slice(0, 3).map(m => m.merchant).join(', ')}\nForecast Next Month: ${formatCurrency(forecast.nextMonthExpense)}`;

            return { text, parsed };
        } catch (e) {
            return { text: 'No financial data available yet.', parsed: {} };
        }
    }
}

export default new LLMService();
