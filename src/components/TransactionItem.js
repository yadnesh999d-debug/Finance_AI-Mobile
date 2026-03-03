// FinanceAI — TransactionItem
// Displays a single transaction row with category icon and format

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../styles/theme';
import { formatCurrency, formatDate } from '../utils/formatters';
import categoryAgent from '../agents/categoryAgent';

export default function TransactionItem({ transaction, onPress, isDark = true }) {
    const theme = isDark ? Colors.dark : Colors.light;
    const isIncome = transaction.type === 'income';
    const amountColor = isIncome ? Colors.income : theme.text;
    const catColor = Colors.categories[transaction.category] || Colors.primary;
    const icon = categoryAgent.getCategoryIcon(transaction.category);

    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={onPress}
            style={[styles.container, { borderBottomColor: theme.borderLight }]}
        >
            <View style={[styles.iconContainer, { backgroundColor: `${catColor}15` }]}>
                <Text style={styles.icon}>{icon}</Text>
            </View>

            <View style={styles.detailsContainer}>
                <Text style={[styles.description, { color: theme.text }]} numberOfLines={1}>
                    {transaction.description}
                </Text>
                <Text style={[styles.date, { color: theme.textMuted }]}>
                    {formatDate(transaction.date)} • {transaction.source.toUpperCase()}
                </Text>
            </View>

            <View style={styles.amountContainer}>
                <Text style={[styles.amount, { color: amountColor }]}>
                    {isIncome ? '+' : ''}{formatCurrency(transaction.amount, transaction.currency)}
                </Text>
                <View style={[styles.categoryPill, { backgroundColor: `${catColor}20` }]}>
                    <Text style={[styles.categoryText, { color: catColor }]}>
                        {transaction.category}
                    </Text>
                </View>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.lg,
        borderBottomWidth: 1,
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: BorderRadius.round,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.md,
    },
    icon: {
        fontSize: FontSize.xl,
    },
    detailsContainer: {
        flex: 1,
        marginRight: Spacing.md,
    },
    description: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.medium,
        marginBottom: 4,
    },
    date: {
        fontSize: FontSize.xs,
    },
    amountContainer: {
        alignItems: 'flex-end',
    },
    amount: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        marginBottom: 6,
    },
    categoryPill: {
        paddingHorizontal: Spacing.sm,
        paddingVertical: 2,
        borderRadius: BorderRadius.round,
    },
    categoryText: {
        fontSize: FontSize.xs - 2,
        fontWeight: FontWeight.semiBold,
        textTransform: 'uppercase',
    },
});
