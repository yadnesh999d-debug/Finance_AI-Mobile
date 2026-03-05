import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Dimensions, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { PieChart, BarChart } from 'react-native-chart-kit';

import { Colors, Spacing, FontSize, FontWeight, BorderRadius } from '../styles/theme';
import { PERIOD_FILTERS, ACCOUNT_TYPES } from '../utils/constants';
import { formatCurrency, formatCompactCurrency } from '../utils/formatters';

import storageAgent from '../agents/storageAgent';
import analyticsAgent from '../agents/analyticsAgent';
import smsAgent from '../agents/smsAgent';

import MetricCard from '../components/MetricCard';
import FilterChips from '../components/FilterChips';
import TransactionItem from '../components/TransactionItem';

const screenWidth = Dimensions.get('window').width;

export default function DashboardScreen({ navigation }) {
    const [refreshing, setRefreshing] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [period, setPeriod] = useState('this_month');
    const [sourceFilter, setSourceFilter] = useState('all');

    const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, balance: 0 });
    const [healthScore, setHealthScore] = useState(null);
    const [categories, setCategories] = useState([]);
    const [monthly, setMonthly] = useState([]);
    const [recentTxns, setRecentTxns] = useState([]);

    const loadData = async () => {
        try {
            const filters = getPeriodDates(period);
            if (sourceFilter !== 'all') filters.accountType = sourceFilter;

            // 1. Load Summary
            const sum = await storageAgent.getSpendingSummary(filters);
            setSummary({
                totalIncome: sum.totalIncome,
                totalExpense: sum.totalExpense,
                balance: (sum.totalIncome || 0) - (sum.totalExpense || 0)
            });

            // 2. Load Health Score
            const health = await analyticsAgent.computeHealthScore(filters);
            setHealthScore(health);

            // 3. Load Category Breakdown (Top 5)
            const cats = await storageAgent.getCategoryBreakdown(filters);
            setCategories(cats.slice(0, 5));

            // 4. Load Monthly Trends for Bar Chart
            const months = await storageAgent.getMonthlyTotals(6);
            setMonthly([...months].reverse());

            // 5. Load Recent Txns
            const recent = await storageAgent.getTransactions({ limit: 5 });
            setRecentTxns(recent);

        } catch (e) {
            console.warn('[Dashboard] Load error:', e);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [period, sourceFilter])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    };

    const handleSmsSync = async () => {
        try {
            setSyncing(true);
            const granted = await smsAgent.requestPermission();
            if (!granted) {
                Alert.alert('Permission Denied', 'FinanceAI needs SMS permission to read bank messages.');
                return;
            }

            const lastSync = await storageAgent.getSetting('lastSmsSync');
            const newTxns = await smsAgent.readBankSMS(lastSync);

            if (newTxns.length > 0) {
                const result = await storageAgent.addTransactions(newTxns);
                await storageAgent.setSetting('lastSmsSync', new Date().toISOString());
                Alert.alert('Sync Complete', `Found and secured ${result.inserted} new transactions.`);
                await loadData();
            } else {
                Alert.alert('Sync Complete', 'No new bank transactions found in your SMS.');
            }
        } catch (error) {
            console.warn('[Dashboard] Sync error:', error);
            const msg = error.message || 'Unknown error';
            Alert.alert('Sync Failed', `Error: ${msg}\n\nPlease ensure SMS permissions are fully granted in System Settings.`);
        } finally {
            setSyncing(false);
        }
    };

    // Helper to get actual date ranges from period keys
    const getPeriodDates = (p) => {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();

        if (p === 'this_month') {
            return {
                startDate: new Date(currentYear, currentMonth, 1).toISOString().split('T')[0],
                endDate: new Date(currentYear, currentMonth + 1, 0).toISOString().split('T')[0]
            };
        }
        if (p === 'last_month') {
            return {
                startDate: new Date(currentYear, currentMonth - 1, 1).toISOString().split('T')[0],
                endDate: new Date(currentYear, currentMonth, 0).toISOString().split('T')[0]
            };
        }
        if (p === 'quarter') {
            return {
                startDate: new Date(currentYear, currentMonth - 3, 1).toISOString().split('T')[0],
                endDate: new Date(currentYear, currentMonth + 1, 0).toISOString().split('T')[0]
            };
        }
        if (p === 'year') {
            return {
                startDate: new Date(currentYear, 0, 1).toISOString().split('T')[0],
                endDate: new Date(currentYear, 11, 31).toISOString().split('T')[0]
            };
        }
        return {}; // 'all'
    };

    const chartConfig = {
        backgroundGradientFrom: Colors.dark.surface,
        backgroundGradientTo: Colors.dark.surface,
        color: (opacity = 1) => `rgba(108, 99, 255, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
        strokeWidth: 2,
        barPercentage: 0.6,
        useShadowColorFromDataset: false,
        decimalPlaces: 0,
    };

    // Format data for Pie Chart
    const pieData = categories.map(c => ({
        name: c.category,
        amount: c.total,
        color: Colors.categories[c.category] || Colors.primary,
        legendFontColor: Colors.dark.textSecondary,
        legendFontSize: 12,
    }));

    // Format data for Bar Chart
    const barData = {
        labels: monthly.map(m => {
            const [y, mm] = m.month.split('-');
            const d = new Date(y, parseInt(mm) - 1, 1);
            return d.toLocaleDateString('en-US', { month: 'short' });
        }),
        datasets: [{
            data: monthly.map(m => m.expense || 0),
        }]
    };

    return (
        <ScrollView
            style={styles.container}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        >
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <View>
                        <Text style={styles.greeting}>FinanceAI</Text>
                        <Text style={styles.subtitle}>Your Private Assistant</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.syncButton}
                        onPress={handleSmsSync}
                        disabled={syncing}
                    >
                        {syncing ? (
                            <ActivityIndicator size="small" color="#FFF" />
                        ) : (
                            <Text style={styles.syncButtonText}>Sync SMS</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            <View style={{ marginBottom: Spacing.md }}>
                <FilterChips options={PERIOD_FILTERS} selected={period} onSelect={setPeriod} />
            </View>

            {/* Primary Metrics */}
            <View style={styles.metricsContainer}>
                <MetricCard
                    title="Spent"
                    amount={formatCurrency(summary.totalExpense)}
                    icon="💸"
                    color={Colors.expense}
                />
                <MetricCard
                    title="Income"
                    amount={formatCurrency(summary.totalIncome)}
                    icon="💰"
                    color={Colors.income}
                />
            </View>

            {/* Secondary Metrics */}
            <View style={styles.metricsContainer}>
                {healthScore && (
                    <MetricCard
                        title="Health Score"
                        amount={`${healthScore.score}/100`}
                        subtitle={healthScore.label}
                        icon="❤️‍🔥"
                        color={healthScore.color}
                    />
                )}
                <MetricCard
                    title="Net Savings"
                    amount={formatCurrency(summary.balance)}
                    icon="🏦"
                    color={summary.balance >= 0 ? Colors.income : Colors.expense}
                />
            </View>

            {/* Category Donut Chart */}
            {categories.length > 0 && (
                <View style={styles.chartCard}>
                    <Text style={styles.sectionTitle}>Spending by Category</Text>
                    <PieChart
                        data={pieData}
                        width={screenWidth - Spacing.lg * 2}
                        height={200}
                        chartConfig={chartConfig}
                        accessor="amount"
                        backgroundColor="transparent"
                        paddingLeft="0"
                        absolute
                    />
                </View>
            )}

            {/* Monthly Bar Chart */}
            {monthly.length > 0 && (
                <View style={styles.chartCard}>
                    <Text style={styles.sectionTitle}>6-Month Trend (Expenses)</Text>
                    <BarChart
                        data={barData}
                        width={screenWidth - Spacing.lg * 3}
                        height={220}
                        yAxisLabel="₹"
                        yAxisSuffix=""
                        chartConfig={chartConfig}
                        verticalLabelRotation={0}
                        fromZero={true}
                        style={{ borderRadius: BorderRadius.md, paddingTop: 10 }}
                    />
                </View>
            )}

            {/* Recent Transactions */}
            <View style={styles.listSection}>
                <View style={styles.listHeader}>
                    <Text style={styles.sectionTitle}>Recent Transactions</Text>
                    <Text style={styles.seeAll} onPress={() => navigation.navigate('Transactions')}>See All</Text>
                </View>

                {recentTxns.length === 0 ? (
                    <Text style={styles.emptyText}>No transactions found.</Text>
                ) : (
                    recentTxns.map(tx => (
                        <TransactionItem
                            key={tx.id}
                            transaction={tx}
                            onPress={() => console.log('Txn parsed: ', tx.id)}
                        />
                    ))
                )}
            </View>

            <View style={{ height: 40 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
    },
    header: {
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.xl,
        paddingBottom: Spacing.md,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    syncButton: {
        backgroundColor: Colors.primary + '30',
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: BorderRadius.round,
        borderWidth: 1,
        borderColor: Colors.primary + '50',
    },
    syncButtonText: {
        color: Colors.primaryLight,
        fontSize: FontSize.sm,
        fontWeight: FontWeight.bold,
    },
    greeting: {
        fontSize: FontSize.xxxl,
        fontWeight: FontWeight.bold,
        color: Colors.dark.text,
    },
    subtitle: {
        fontSize: FontSize.md,
        color: Colors.dark.textSecondary,
        marginBottom: Spacing.xs,
    },
    metricsContainer: {
        flexDirection: 'row',
        paddingHorizontal: Spacing.lg,
        marginBottom: Spacing.md,
    },
    chartCard: {
        margin: Spacing.lg,
        padding: Spacing.md,
        backgroundColor: Colors.dark.surface,
        borderRadius: BorderRadius.lg,
        borderWidth: 1,
        borderColor: Colors.dark.border,
    },
    sectionTitle: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.dark.text,
        marginBottom: Spacing.md,
    },
    listSection: {
        marginTop: Spacing.md,
    },
    listHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.lg,
        marginBottom: Spacing.md,
    },
    seeAll: {
        color: Colors.primary,
        fontWeight: FontWeight.bold,
    },
    emptyText: {
        color: Colors.dark.textMuted,
        textAlign: 'center',
        padding: Spacing.xl,
    }
});
