// FinanceAI — FilterChips
// Reusable horizontal list of selectable filter chips

import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../styles/theme';

export default function FilterChips({ options, selected, onSelect, isDark = true }) {
    const theme = isDark ? Colors.dark : Colors.light;

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.container}
        >
            {options.map((option) => {
                const isSelected = selected === option.key;
                return (
                    <TouchableOpacity
                        key={option.key}
                        activeOpacity={0.7}
                        onPress={() => onSelect(option.key)}
                        style={[
                            styles.chip,
                            { backgroundColor: isSelected ? Colors.primary : theme.cardBorder },
                            isSelected && styles.chipSelected
                        ]}
                    >
                        <Text
                            style={[
                                styles.text,
                                { color: isSelected ? '#FFF' : theme.textSecondary },
                                isSelected && styles.textSelected
                            ]}
                        >
                            {option.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
        flexDirection: 'row',
        alignItems: 'center',
    },
    chip: {
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
        borderRadius: BorderRadius.round,
        marginRight: Spacing.sm,
    },
    chipSelected: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 4,
    },
    text: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.medium,
    },
    textSelected: {
        fontWeight: FontWeight.bold,
    },
});
