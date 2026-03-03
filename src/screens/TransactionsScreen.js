import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { Colors, Spacing, FontSize, FontWeight, BorderRadius } from '../styles/theme';
import { CATEGORIES } from '../utils/constants';
import { formatCurrency } from '../utils/formatters';

import storageAgent from '../agents/storageAgent';
import TransactionItem from '../components/TransactionItem';

export default function TransactionsScreen({ navigation }) {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');

    // Filters
    const [category, setCategory] = useState('all');
    const [type, setType] = useState('all'); // 'all', 'income', 'expense'

    // Pagination
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const LIMIT = 50;

    const loadTransactions = async (reset = false) => {
        if (loading || (!hasMore && !reset)) return;
        setLoading(true);

        try {
            const offset = reset ? 0 : page * LIMIT;
            const filters = {
                limit: LIMIT,
                offset,
            };

            if (search.trim()) filters.search = search;
            if (category !== 'all') filters.category = category;
            if (type !== 'all') filters.type = type;

            const data = await storageAgent.getTransactions(filters);

            if (reset) {
                setTransactions(data);
                setPage(1);
            } else {
                setTransactions(prev => [...prev, ...data]);
                setPage(p => p + 1);
            }

            setHasMore(data.length === LIMIT);
        } catch (e) {
            console.warn('[Transactions] Load error:', e);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadTransactions(true);
        }, [category, type, search])
    );

    const renderHeader = () => (
        <View style={styles.headerContainer}>
            <TextInput
                style={styles.searchInput}
                placeholder="Search transactions..."
                placeholderTextColor={Colors.dark.textMuted}
                value={search}
                onChangeText={setSearch}
            />

            {/* Category Horizontal Roll */}
            <View style={styles.filterRow}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <TouchableOpacity
                        style={[styles.chip, category === 'all' && styles.chipActive]}
                        onPress={() => setCategory('all')}
                    >
                        <Text style={[styles.chipText, category === 'all' && styles.chipTextActive]}>All</Text>
                    </TouchableOpacity>
                    {CATEGORIES.map(cat => (
                        <TouchableOpacity
                            key={cat}
                            style={[styles.chip, category === cat && styles.chipActive]}
                            onPress={() => setCategory(cat)}
                        >
                            <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>{cat}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Type Toggle */}
            <View style={styles.typeRow}>
                {['all', 'expense', 'income'].map(t => (
                    <TouchableOpacity
                        key={t}
                        style={[styles.typeChip, type === t && styles.typeChipActive]}
                        onPress={() => setType(t)}
                    >
                        <Text style={[styles.typeText, type === t && styles.typeTextActive]}>
                            {t.charAt(0).toUpperCase() + t.slice(1)}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <FlatList
                data={transactions}
                keyExtractor={item => item.id.toString()}
                renderItem={({ item }) => (
                    <TransactionItem
                        transaction={item}
                        onPress={() => console.log('Txn clicked', item.id)}
                    />
                )}
                ListHeaderComponent={renderHeader}
                ListEmptyComponent={
                    !loading && <Text style={styles.emptyText}>No matching transactions found.</Text>
                }
                onEndReached={() => loadTransactions(false)}
                onEndReachedThreshold={0.5}
                contentContainerStyle={{ paddingBottom: Spacing.huge }}
            />
        </View>
    );
}

// Need ScrollView for the horizontal chips
import { ScrollView } from 'react-native';

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
    },
    headerContainer: {
        padding: Spacing.lg,
        backgroundColor: Colors.dark.surface,
        borderBottomWidth: 1,
        borderBottomColor: Colors.dark.border,
    },
    searchInput: {
        backgroundColor: Colors.dark.background,
        color: Colors.dark.text,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderColor: Colors.dark.border,
        marginBottom: Spacing.md,
        fontSize: FontSize.md,
    },
    filterRow: {
        flexDirection: 'row',
        marginBottom: Spacing.md,
    },
    chip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: BorderRadius.round,
        backgroundColor: Colors.dark.background,
        marginRight: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.dark.border,
    },
    chipActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    chipText: {
        color: Colors.dark.textSecondary,
        fontSize: FontSize.sm,
        fontWeight: FontWeight.medium,
    },
    chipTextActive: {
        color: '#FFF',
        fontWeight: FontWeight.bold,
    },
    typeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    typeChip: {
        flex: 1,
        paddingVertical: Spacing.sm,
        alignItems: 'center',
        marginHorizontal: Spacing.xs,
        borderRadius: BorderRadius.md,
        backgroundColor: Colors.dark.background,
    },
    typeChipActive: {
        backgroundColor: Colors.dark.surfaceLight,
        borderWidth: 1,
        borderColor: Colors.primary,
    },
    typeText: {
        color: Colors.dark.textMuted,
        fontWeight: FontWeight.medium,
    },
    typeTextActive: {
        color: Colors.primary,
        fontWeight: FontWeight.bold,
    },
    emptyText: {
        color: Colors.dark.textMuted,
        textAlign: 'center',
        padding: Spacing.huge,
        fontSize: FontSize.md,
    }
});
