import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import analyticsAgent from '../agents/analyticsAgent';
import { Colors, Spacing, FontSize, FontWeight, BorderRadius, Shadow } from '../styles/theme';

export default function SuggestionsScreen() {
    const [healthScore, setHealthScore] = useState(null);
    const [alerts, setAlerts] = useState([]);
    const [forecast, setForecast] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    const loadInsights = async () => {
        try {
            const [score, currentAlerts, monthlyForecast] = await Promise.all([
                analyticsAgent.computeHealthScore(),
                analyticsAgent.generateAlerts(),
                analyticsAgent.forecastNextMonth(),
            ]);
            setHealthScore(score);
            setAlerts(currentAlerts);
            setForecast(monthlyForecast);
        } catch (e) {
            console.warn('[Suggestions] Load error:', e);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadInsights();
        }, [])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await loadInsights();
        setRefreshing(false);
    };

    const renderAlertCard = (alert, idx) => {
        const isHigh = alert.severity === 'high';
        const bgColor = isHigh ? Colors.dangerDark : Colors.dark.surfaceLight;
        const bdColor = isHigh ? Colors.danger : Colors.warning;

        return (
            <View key={idx} style={[styles.alertCard, { backgroundColor: `${bgColor}20`, borderColor: bdColor }]}>
                <Text style={styles.alertIcon}>{alert.icon}</Text>
                <View style={styles.alertTextContainer}>
                    <Text style={[styles.alertTitle, { color: bdColor }]}>{alert.title}</Text>
                    <Text style={styles.alertMessage}>{alert.message}</Text>
                </View>
            </View>
        );
    };

    return (
        <ScrollView
            style={styles.container}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        >
            <Text style={styles.pageTitle}>AI Insights</Text>

            {/* Health Score Gauge (Simplified for now) */}
            {healthScore && (
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Financial Health</Text>
                    <View style={styles.scoreCircle}>
                        <Text style={[styles.scoreValue, { color: healthScore.color }]}>{healthScore.score}</Text>
                        <Text style={styles.scoreMax}>/100</Text>
                    </View>
                    <Text style={[styles.scoreLabel, { color: healthScore.color }]}>{healthScore.label}</Text>

                    <View style={styles.breakdownContainer}>
                        {Object.entries(healthScore.breakdown).map(([key, value], idx) => (
                            <Text key={idx} style={styles.breakdownText}>• {value}</Text>
                        ))}
                    </View>
                </View>
            )}

            {/* Alerts */}
            {alerts.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Requires Attention ({alerts.length})</Text>
                    {alerts.map(renderAlertCard)}
                </View>
            )}

            {/* Forecast */}
            {forecast && forecast.basedOnMonths > 1 && (
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Next Month Forecast</Text>
                    <View style={styles.forecastRow}>
                        <View>
                            <Text style={styles.forecastLabel}>Predicted Income</Text>
                            <Text style={[styles.forecastValue, { color: Colors.income }]}>₹{forecast.predictedIncome.toLocaleString()}</Text>
                        </View>
                        <View>
                            <Text style={styles.forecastLabel}>Predicted Expense</Text>
                            <Text style={[styles.forecastValue, { color: Colors.expense }]}>₹{forecast.predictedExpense.toLocaleString()}</Text>
                        </View>
                    </View>
                    <Text style={styles.forecastNote}>Based on {forecast.basedOnMonths} months of history ({forecast.confidence}% confidence)</Text>
                </View>
            )}

            <View style={{ height: 40 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
        padding: Spacing.lg,
    },
    pageTitle: {
        fontSize: FontSize.xxxl,
        fontWeight: FontWeight.bold,
        color: Colors.dark.text,
        marginBottom: Spacing.xl,
    },
    card: {
        backgroundColor: Colors.dark.surface,
        borderRadius: BorderRadius.lg,
        padding: Spacing.xl,
        marginBottom: Spacing.xl,
        borderWidth: 1,
        borderColor: Colors.dark.border,
        ...Shadow.sm,
    },
    cardTitle: {
        color: Colors.dark.text,
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        marginBottom: Spacing.md,
    },
    scoreCircle: {
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'baseline',
        marginVertical: Spacing.md,
    },
    scoreValue: {
        fontSize: 64,
        fontWeight: FontWeight.extraBold,
    },
    scoreMax: {
        fontSize: FontSize.xl,
        color: Colors.dark.textMuted,
        marginLeft: 4,
    },
    scoreLabel: {
        textAlign: 'center',
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        marginBottom: Spacing.lg,
        textTransform: 'uppercase',
    },
    breakdownContainer: {
        backgroundColor: Colors.dark.background,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
    },
    breakdownText: {
        color: Colors.dark.textSecondary,
        fontSize: FontSize.sm,
        marginBottom: 4,
    },
    section: {
        marginBottom: Spacing.xl,
    },
    sectionTitle: {
        color: Colors.dark.text,
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        marginBottom: Spacing.md,
    },
    alertCard: {
        flexDirection: 'row',
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        marginBottom: Spacing.sm,
        alignItems: 'center',
    },
    alertIcon: {
        fontSize: 24,
        marginRight: Spacing.md,
    },
    alertTextContainer: {
        flex: 1,
    },
    alertTitle: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        marginBottom: 4,
    },
    alertMessage: {
        color: Colors.dark.textSecondary,
        fontSize: FontSize.sm,
    },
    forecastRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: Spacing.md,
    },
    forecastLabel: {
        color: Colors.dark.textSecondary,
        fontSize: FontSize.sm,
    },
    forecastValue: {
        fontSize: FontSize.xl,
        fontWeight: FontWeight.bold,
    },
    forecastNote: {
        color: Colors.dark.textMuted,
        fontSize: FontSize.xs,
        fontStyle: 'italic',
        textAlign: 'center',
    }
});
