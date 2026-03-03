// FinanceAI — AnalyticsAgent
// Health score, trend analysis, recurring detection, cash flow forecasting

import { HEALTH_SCORE } from '../utils/constants';
import storageAgent from './storageAgent';

class AnalyticsAgent {

    // ─── FINANCIAL HEALTH SCORE ───────────────────────────────────

    async computeHealthScore(filters = {}) {
        const summary = await storageAgent.getSpendingSummary(filters);
        const { totalIncome, totalExpense, transactionCount } = summary;

        if (transactionCount === 0) {
            return { score: 0, label: 'No Data', color: '#78909C', breakdown: {} };
        }

        let score = 50; // Base score
        const breakdown = {};

        // 1. Savings rate (0-30 points)
        if (totalIncome > 0) {
            const savingsRate = (totalIncome - totalExpense) / totalIncome;
            if (savingsRate >= 0.3) { score += 30; breakdown.savings = '+30 (>30% savings)'; }
            else if (savingsRate >= 0.2) { score += 22; breakdown.savings = '+22 (>20% savings)'; }
            else if (savingsRate >= 0.1) { score += 15; breakdown.savings = '+15 (>10% savings)'; }
            else if (savingsRate >= 0) { score += 5; breakdown.savings = '+5 (barely saving)'; }
            else { score -= 15; breakdown.savings = '-15 (spending > income)'; }
        } else {
            // No income data — can't assess savings
            breakdown.savings = '+0 (no income data)';
        }

        // 2. Category diversity (0-10 points) — spreading spending is healthier
        const categories = await storageAgent.getCategoryBreakdown(filters);
        const totalCatSpending = categories.reduce((sum, c) => sum + c.total, 0);
        if (categories.length > 0 && totalCatSpending > 0) {
            const topCatPercent = (categories[0].total / totalCatSpending) * 100;
            if (topCatPercent < 30) { score += 10; breakdown.diversity = '+10 (well diversified)'; }
            else if (topCatPercent < 50) { score += 5; breakdown.diversity = '+5 (moderate diversity)'; }
            else { score -= 5; breakdown.diversity = '-5 (spending concentrated)'; }
        }

        // 3. Spending trend (0-10 points) — decreasing spend is good
        const monthlyTotals = await storageAgent.getMonthlyTotals(3);
        if (monthlyTotals.length >= 2) {
            const recent = monthlyTotals[0]?.expense || 0;
            const previous = monthlyTotals[1]?.expense || 0;
            if (previous > 0) {
                const change = ((recent - previous) / previous) * 100;
                if (change < -10) { score += 10; breakdown.trend = '+10 (spending decreasing)'; }
                else if (change < 5) { score += 5; breakdown.trend = '+5 (spending stable)'; }
                else if (change < 20) { score -= 3; breakdown.trend = '-3 (spending rising)'; }
                else { score -= 10; breakdown.trend = '-10 (spending spiking)'; }
            }
        }

        // Clamp score
        score = Math.max(0, Math.min(100, Math.round(score)));

        // Determine label and color
        let label, color;
        if (score >= HEALTH_SCORE.EXCELLENT.min) { label = HEALTH_SCORE.EXCELLENT.label; color = HEALTH_SCORE.EXCELLENT.color; }
        else if (score >= HEALTH_SCORE.GOOD.min) { label = HEALTH_SCORE.GOOD.label; color = HEALTH_SCORE.GOOD.color; }
        else if (score >= HEALTH_SCORE.FAIR.min) { label = HEALTH_SCORE.FAIR.label; color = HEALTH_SCORE.FAIR.color; }
        else if (score >= HEALTH_SCORE.POOR.min) { label = HEALTH_SCORE.POOR.label; color = HEALTH_SCORE.POOR.color; }
        else { label = HEALTH_SCORE.CRITICAL.label; color = HEALTH_SCORE.CRITICAL.color; }

        return { score, label, color, breakdown, summary };
    }

    // ─── ALERTS & INSIGHTS ───────────────────────────────────────

    async generateAlerts(filters = {}) {
        const alerts = [];

        // Get current and previous period data
        const monthlyTotals = await storageAgent.getMonthlyTotals(3);
        const currentCategories = await storageAgent.getCategoryBreakdown(filters);
        const totalSpending = currentCategories.reduce((sum, c) => sum + c.total, 0);

        // 1. Rising spending trends
        if (monthlyTotals.length >= 2) {
            const recent = monthlyTotals[0]?.expense || 0;
            const previous = monthlyTotals[1]?.expense || 0;
            if (previous > 0) {
                const change = ((recent - previous) / previous) * 100;
                if (change > 20) {
                    alerts.push({
                        type: 'spending_spike',
                        severity: 'high',
                        icon: '📈',
                        title: 'Spending Spike Detected',
                        message: `Your spending is up ${change.toFixed(0)}% compared to last month.`,
                        value: change,
                    });
                }
            }
        }

        // 2. Category dominance
        if (currentCategories.length > 0 && totalSpending > 0) {
            const dominant = currentCategories[0];
            const dominance = (dominant.total / totalSpending) * 100;
            if (dominance > 40) {
                alerts.push({
                    type: 'category_dominance',
                    severity: 'medium',
                    icon: '⚠️',
                    title: `${dominant.category} Dominates Spending`,
                    message: `${dominant.category} accounts for ${dominance.toFixed(0)}% of all spending.`,
                    value: dominance,
                    category: dominant.category,
                });
            }
        }

        // 3. Individual category spikes (vs 3-month average)
        if (monthlyTotals.length >= 2) {
            // This would need per-category monthly data, simplified version:
            for (const cat of currentCategories.slice(0, 5)) {
                if (cat.total > totalSpending * 0.3 && cat.count > 5) {
                    alerts.push({
                        type: 'high_frequency',
                        severity: 'low',
                        icon: '🔄',
                        title: `Frequent ${cat.category} Spending`,
                        message: `${cat.count} transactions in ${cat.category} this period.`,
                        value: cat.count,
                        category: cat.category,
                    });
                }
            }
        }

        // 4. Large transaction alert
        const summary = await storageAgent.getSpendingSummary(filters);
        if (summary.avgExpense > 0) {
            const threshold = summary.avgExpense * 5;
            const largeTxns = await storageAgent.getTransactions({
                ...filters,
                type: 'expense',
                minAmount: threshold,
            });
            if (largeTxns.length > 0) {
                alerts.push({
                    type: 'large_transaction',
                    severity: 'medium',
                    icon: '💸',
                    title: 'Large Transactions Found',
                    message: `${largeTxns.length} transactions exceed 5x your average spending.`,
                    value: largeTxns.length,
                });
            }
        }

        return alerts;
    }

    // ─── RECURRING PAYMENT DETECTION ──────────────────────────────

    async detectRecurringPayments() {
        const allTxns = await storageAgent.getTransactions({ type: 'expense', limit: 5000 });
        const merchantGroups = {};

        // Group by merchant + similar amount
        for (const tx of allTxns) {
            const key = this._normalizeForRecurring(tx.description, tx.amount);
            if (!merchantGroups[key]) merchantGroups[key] = [];
            merchantGroups[key].push(tx);
        }

        const recurring = [];

        for (const [key, txns] of Object.entries(merchantGroups)) {
            if (txns.length < 2) continue;

            // Sort by date
            txns.sort((a, b) => new Date(a.date) - new Date(b.date));

            // Calculate intervals between transactions
            const intervals = [];
            for (let i = 1; i < txns.length; i++) {
                const days = (new Date(txns[i].date) - new Date(txns[i - 1].date)) / (1000 * 60 * 60 * 24);
                intervals.push(days);
            }

            if (intervals.length === 0) continue;

            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const stdDev = Math.sqrt(
                intervals.reduce((sum, i) => sum + Math.pow(i - avgInterval, 2), 0) / intervals.length
            );

            // If consistent interval (low std dev relative to mean), it's recurring
            const consistency = avgInterval > 0 ? stdDev / avgInterval : 999;
            if (consistency < 0.3 && avgInterval >= 7) {
                let frequency = 'irregular';
                if (avgInterval >= 25 && avgInterval <= 35) frequency = 'monthly';
                else if (avgInterval >= 80 && avgInterval <= 100) frequency = 'quarterly';
                else if (avgInterval >= 350 && avgInterval <= 380) frequency = 'yearly';
                else if (avgInterval >= 12 && avgInterval <= 16) frequency = 'biweekly';
                else if (avgInterval >= 5 && avgInterval <= 9) frequency = 'weekly';

                recurring.push({
                    description: txns[0].description,
                    merchant: txns[0].merchant,
                    category: txns[0].category,
                    avgAmount: txns.reduce((s, t) => s + t.amount, 0) / txns.length,
                    frequency,
                    avgInterval: Math.round(avgInterval),
                    occurrences: txns.length,
                    lastDate: txns[txns.length - 1].date,
                    nextExpected: this._addDays(txns[txns.length - 1].date, avgInterval),
                });
            }
        }

        return recurring.sort((a, b) => b.avgAmount - a.avgAmount);
    }

    // ─── CASH FLOW FORECASTING ────────────────────────────────────

    async forecastNextMonth() {
        const monthlyTotals = await storageAgent.getMonthlyTotals(6);
        if (monthlyTotals.length < 2) {
            return { predictedIncome: 0, predictedExpense: 0, confidence: 0 };
        }

        // Simple moving average forecast
        const incomes = monthlyTotals.map(m => m.income).reverse();
        const expenses = monthlyTotals.map(m => m.expense).reverse();

        const predictedIncome = this._weightedAverage(incomes);
        const predictedExpense = this._weightedAverage(expenses);

        // Confidence based on data consistency
        const incomeStdDev = this._stdDev(incomes);
        const expenseStdDev = this._stdDev(expenses);
        const avgIncome = incomes.reduce((a, b) => a + b, 0) / incomes.length;
        const avgExpense = expenses.reduce((a, b) => a + b, 0) / expenses.length;

        const incomeCV = avgIncome > 0 ? incomeStdDev / avgIncome : 1;
        const expenseCV = avgExpense > 0 ? expenseStdDev / avgExpense : 1;
        const confidence = Math.max(0, Math.min(100, Math.round((1 - (incomeCV + expenseCV) / 2) * 100)));

        return {
            predictedIncome: Math.round(predictedIncome),
            predictedExpense: Math.round(predictedExpense),
            predictedSavings: Math.round(predictedIncome - predictedExpense),
            confidence,
            basedOnMonths: monthlyTotals.length,
        };
    }

    // ─── SPENDING VELOCITY ────────────────────────────────────────

    async getSpendingVelocity() {
        const now = new Date();
        const dayOfMonth = now.getDate();
        const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

        // Current month spending so far
        const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
        const today = now.toISOString().split('T')[0];

        const currentSummary = await storageAgent.getSpendingSummary({
            startDate: startOfMonth,
            endDate: today,
        });

        // Last month's total
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthStart = lastMonth.toISOString().split('T')[0];
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];

        const lastSummary = await storageAgent.getSpendingSummary({
            startDate: lastMonthStart,
            endDate: lastMonthEnd,
        });

        const currentDaily = dayOfMonth > 0 ? currentSummary.totalExpense / dayOfMonth : 0;
        const projectedTotal = currentDaily * daysInMonth;
        const lastMonthTotal = lastSummary.totalExpense;

        let velocityPercent = 0;
        if (lastMonthTotal > 0) {
            velocityPercent = ((projectedTotal - lastMonthTotal) / lastMonthTotal) * 100;
        }

        return {
            currentSpent: currentSummary.totalExpense,
            dailyAverage: Math.round(currentDaily),
            projectedTotal: Math.round(projectedTotal),
            lastMonthTotal: Math.round(lastMonthTotal),
            velocityPercent: Math.round(velocityPercent),
            daysElapsed: dayOfMonth,
            daysRemaining: daysInMonth - dayOfMonth,
        };
    }

    // ─── HELPERS ──────────────────────────────────────────────────

    _normalizeForRecurring(description, amount) {
        const desc = (description || '').toLowerCase()
            .replace(/\d{10,}/g, '') // Remove reference numbers
            .replace(/\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/g, '') // Remove dates
            .replace(/[^a-z\s]/g, '')
            .trim()
            .split(/\s+/)
            .slice(0, 3)
            .join('_');
        const roundedAmt = Math.round(amount / 10) * 10; // Round to nearest 10
        return `${desc}|${roundedAmt}`;
    }

    _weightedAverage(values) {
        if (values.length === 0) return 0;
        // More recent values get higher weight
        let weightedSum = 0;
        let weightTotal = 0;
        values.forEach((v, i) => {
            const weight = i + 1; // Later = more recent = higher weight
            weightedSum += v * weight;
            weightTotal += weight;
        });
        return weightedSum / weightTotal;
    }

    _stdDev(values) {
        if (values.length === 0) return 0;
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        return Math.sqrt(values.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / values.length);
    }

    _addDays(dateStr, days) {
        const date = new Date(dateStr);
        date.setDate(date.getDate() + Math.round(days));
        return date.toISOString().split('T')[0];
    }
}

export default new AnalyticsAgent();
