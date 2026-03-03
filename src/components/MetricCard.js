// FinanceAI — MetricCard
// Reusable metric card for dashboard (e.g. Total Income, Total Expense, Savings Rate)

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadow } from '../styles/theme';

export default function MetricCard({ title, amount, subtitle, icon, color = Colors.primary, isDark = true }) {
    const theme = isDark ? Colors.dark : Colors.light;

    return (
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <View style={styles.header}>
                <View style={[styles.iconContainer, { backgroundColor: `${color}20` }]}>
                    <Text style={styles.icon}>{icon}</Text>
                </View>
                <Text style={[styles.title, { color: theme.textSecondary }]}>{title}</Text>
            </View>

            <Text style={[styles.amount, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
                {amount}
            </Text>

            {subtitle && (
                <Text style={[styles.subtitle, { color: theme.textMuted }]}>
                    {subtitle}
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        flex: 1,
        minWidth: 140,
        padding: Spacing.lg,
        borderRadius: BorderRadius.xl,
        borderWidth: 1,
        ...Shadow.sm,
        marginRight: Spacing.md,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: BorderRadius.round,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.sm,
    },
    icon: {
        fontSize: FontSize.md,
    },
    title: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.medium,
    },
    amount: {
        fontSize: FontSize.xxl,
        fontWeight: FontWeight.bold,
        marginBottom: Spacing.xs,
    },
    subtitle: {
        fontSize: FontSize.xs,
    },
});
