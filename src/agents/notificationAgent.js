// FinanceAI — NotificationAgent
// Local push notifications for spending alerts, budget warnings, digests

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NOTIFICATION_TYPES } from '../utils/constants';
import storageAgent from './storageAgent';
import analyticsAgent from './analyticsAgent';

// Configure notification behavior
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

class NotificationAgent {

    // ─── SETUP ────────────────────────────────────────────────────

    async initialize() {
        try {
            const { status: existing } = await Notifications.getPermissionsAsync();
            let finalStatus = existing;

            if (existing !== 'granted') {
                const { status } = await Notifications.requestPermissionsAsync();
                finalStatus = status;
            }

            if (finalStatus !== 'granted') {
                console.log('[NotificationAgent] Permission not granted');
                return false;
            }

            // Set notification channel for Android
            if (Platform.OS === 'android') {
                await Notifications.setNotificationChannelAsync('finance-alerts', {
                    name: 'Finance Alerts',
                    importance: Notifications.AndroidImportance.HIGH,
                    vibrationPattern: [0, 250, 250, 250],
                    lightColor: '#6C63FF',
                });

                await Notifications.setNotificationChannelAsync('finance-digest', {
                    name: 'Weekly & Monthly Digest',
                    importance: Notifications.AndroidImportance.DEFAULT,
                });
            }

            console.log('[NotificationAgent] Initialized');
            return true;
        } catch (error) {
            console.warn('[NotificationAgent] Init error:', error);
            return false;
        }
    }

    // ─── SEND NOTIFICATIONS ──────────────────────────────────────

    async send(title, body, type = 'general', data = {}) {
        try {
            const id = await Notifications.scheduleNotificationAsync({
                content: {
                    title,
                    body,
                    data: { type, ...data },
                    sound: true,
                    ...(Platform.OS === 'android' ? {
                        channelId: type.includes('digest') || type.includes('report')
                            ? 'finance-digest'
                            : 'finance-alerts',
                    } : {}),
                },
                trigger: null, // Send immediately
            });

            // Log notification
            try {
                const db = (await import('../services/database')).getDatabase();
                await db.runAsync(
                    'INSERT INTO notification_log (type, title, body, data) VALUES (?, ?, ?, ?)',
                    [type, title, body, JSON.stringify(data)]
                );
            } catch { }

            return id;
        } catch (error) {
            console.warn('[NotificationAgent] Send error:', error);
            return null;
        }
    }

    // ─── SPENDING SPIKE CHECK ────────────────────────────────────

    async checkSpendingSpikes() {
        try {
            const enabled = await storageAgent.getSetting('notificationsEnabled');
            if (enabled !== 'true') return;

            const threshold = parseFloat(await storageAgent.getSetting('spikeThreshold') || '2.0');
            const velocity = await analyticsAgent.getSpendingVelocity();

            if (velocity.velocityPercent > (threshold * 100 - 100)) {
                await this.send(
                    '📈 Spending Spike Alert',
                    `You're spending ${velocity.velocityPercent}% more than last month. Projected total: ₹${velocity.projectedTotal.toLocaleString()}`,
                    NOTIFICATION_TYPES.SPENDING_SPIKE,
                    { velocityPercent: velocity.velocityPercent }
                );
            }

            // Check category-level spikes
            const alerts = await analyticsAgent.generateAlerts();
            for (const alert of alerts) {
                if (alert.type === 'category_dominance') {
                    await this.send(
                        alert.title,
                        alert.message,
                        NOTIFICATION_TYPES.SPENDING_SPIKE,
                        { category: alert.category }
                    );
                }
            }
        } catch (error) {
            console.warn('[NotificationAgent] Spike check error:', error);
        }
    }

    // ─── BUDGET THRESHOLD CHECK ──────────────────────────────────

    async checkBudgetThresholds() {
        try {
            const enabled = await storageAgent.getSetting('notificationsEnabled');
            if (enabled !== 'true') return;

            const budgets = await storageAgent.getBudgets();
            if (budgets.length === 0) return;

            const alertThreshold = parseFloat(
                await storageAgent.getSetting('budgetAlertThreshold') || '0.8'
            );

            // Get current month date range
            const now = new Date();
            const startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
            const endDate = now.toISOString().split('T')[0];

            const categories = await storageAgent.getCategoryBreakdown({
                startDate,
                endDate,
            });

            const categoryMap = {};
            categories.forEach(c => { categoryMap[c.category] = c.total; });

            for (const budget of budgets) {
                const spent = categoryMap[budget.category] || 0;
                const ratio = spent / budget.monthly_limit;

                if (ratio >= 1.0) {
                    await this.send(
                        `🚨 Budget Exceeded: ${budget.category}`,
                        `You've spent ₹${spent.toLocaleString()} on ${budget.category}, exceeding your ₹${budget.monthly_limit.toLocaleString()} budget.`,
                        NOTIFICATION_TYPES.BUDGET_THRESHOLD,
                        { category: budget.category, ratio }
                    );
                } else if (ratio >= alertThreshold) {
                    const percent = Math.round(ratio * 100);
                    await this.send(
                        `⚠️ Budget Warning: ${budget.category}`,
                        `You've used ${percent}% of your ${budget.category} budget (₹${spent.toLocaleString()} / ₹${budget.monthly_limit.toLocaleString()}).`,
                        NOTIFICATION_TYPES.BUDGET_THRESHOLD,
                        { category: budget.category, ratio }
                    );
                }
            }
        } catch (error) {
            console.warn('[NotificationAgent] Budget check error:', error);
        }
    }

    // ─── WEEKLY DIGEST ────────────────────────────────────────────

    async scheduleWeeklyDigest() {
        try {
            // Cancel existing scheduled digests
            await Notifications.cancelAllScheduledNotificationsAsync();

            const enabled = await storageAgent.getSetting('weeklyDigestEnabled');
            if (enabled !== 'true') return;

            // Schedule for Sunday at 10 AM
            await Notifications.scheduleNotificationAsync({
                content: {
                    title: '📊 Weekly Spending Summary',
                    body: 'Tap to see your spending breakdown for this week.',
                    data: { type: NOTIFICATION_TYPES.WEEKLY_DIGEST },
                },
                trigger: {
                    type: 'weekly',
                    weekday: 1, // Sunday
                    hour: 10,
                    minute: 0,
                },
            });
        } catch (error) {
            console.warn('[NotificationAgent] Schedule error:', error);
        }
    }

    // ─── RUN ALL CHECKS ──────────────────────────────────────────

    async runAllChecks() {
        await this.checkSpendingSpikes();
        await this.checkBudgetThresholds();
    }
}

export default new NotificationAgent();
