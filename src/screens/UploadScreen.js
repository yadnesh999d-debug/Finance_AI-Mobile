import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Colors, Spacing, FontSize, FontWeight, BorderRadius } from '../styles/theme';

import parseAgent from '../agents/parseAgent';
import duplicateAgent from '../agents/duplicateAgent';
import storageAgent from '../agents/storageAgent';
import notificationAgent from '../agents/notificationAgent';

export default function UploadScreen() {
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState('');
    const [results, setResults] = useState(null);

    const handleFileUpload = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ['application/pdf', 'text/csv', 'application/vnd.ms-excel'],
                copyToCacheDirectory: true,
            });

            if (result.canceled) return;
            const file = result.assets[0];

            setIsProcessing(true);
            setProgress(`Analyzing ${file.name}...`);
            setResults(null);

            let parsedData;

            try {
                if (file.name.endsWith('.csv')) {
                    parsedData = await parseAgent.parseCSV(file.uri, file.name);
                } else if (file.name.endsWith('.pdf')) {
                    parsedData = await parseAgent.parsePDF(file.uri, file.name);
                } else {
                    throw new Error('Unsupported file format. Please upload PDF or CSV.');
                }

                if (!parsedData.transactions || parsedData.transactions.length === 0) {
                    throw new Error('No valid transactions found in the file.');
                }

                setProgress('Checking for duplicates...');
                const existingFps = await duplicateAgent.getExistingFingerprints(storageAgent);
                const { unique, duplicates, overlapPercent } = duplicateAgent.deduplicateNew(parsedData.transactions, existingFps);

                if (overlapPercent > 80) {
                    Alert.alert(
                        'High Overlay Warning',
                        `This file looks like a duplicate (80%+ overlap).\n\nNew transactions: ${unique.length}\nDuplicates ignored: ${duplicates.length}`,
                        [{ text: 'Proceed', onPress: () => saveTransactions(unique, file.name) }, { text: 'Cancel', style: 'cancel' }]
                    );
                } else {
                    await saveTransactions(unique, file.name);
                }

            } catch (parseError) {
                Alert.alert('Parsing Failed', parseError.message);
            }

        } catch (err) {
            console.warn('[Upload] Picker error:', err);
        } finally {
            setIsProcessing(false);
        }
    };

    const saveTransactions = async (transactions, filename) => {
        if (transactions.length === 0) {
            setResults({ success: 0, duplicate: true, filename });
            return;
        }

        setProgress('Saving data securely...');
        await storageAgent.addTransactions(transactions);

        // Check for spikes immediately after saving
        await notificationAgent.checkSpendingSpikes();
        await notificationAgent.checkBudgetThresholds();

        setResults({ success: transactions.length, duplicate: false, filename });
    };

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.title}>Data Import</Text>
            <Text style={styles.subtitle}>Upload bank statements securely. All processing happens offline on your phone.</Text>

            <View style={styles.uploadCard}>
                <Text style={styles.cardHeader}>Upload Statement</Text>
                <Text style={styles.cardText}>Supported formats: PDF, CSV.</Text>

                <TouchableOpacity
                    style={[styles.uploadButton, isProcessing && styles.uploadButtonDisabled]}
                    onPress={handleFileUpload}
                    disabled={isProcessing}
                >
                    {isProcessing ? (
                        <ActivityIndicator color="#FFF" />
                    ) : (
                        <Text style={styles.uploadButtonText}>Select File</Text>
                    )}
                </TouchableOpacity>

                {isProcessing && (
                    <Text style={styles.progressText}>{progress}</Text>
                )}
            </View>

            {results && (
                <View style={styles.resultCard}>
                    <Text style={styles.resultIcon}>{results.duplicate ? '⚠️' : '✅'}</Text>
                    <Text style={styles.resultTitle}>
                        {results.duplicate ? 'Duplicate File' : 'Import Successful'}
                    </Text>
                    <Text style={styles.resultText}>
                        File: {results.filename}
                    </Text>
                    <Text style={styles.resultText}>
                        {results.duplicate
                            ? 'All transactions were already found in your database.'
                            : `Successfully secured ${results.success} new transactions.`}
                    </Text>
                </View>
            )}

            <View style={styles.infoBox}>
                <Text style={styles.infoTitle}>🔒 100% Private</Text>
                <Text style={styles.infoText}>
                    FinanceAI extracts text directly from your statement on your device. None of your data ever leaves this phone.
                </Text>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
        padding: Spacing.lg,
    },
    title: {
        fontSize: FontSize.xxl,
        fontWeight: FontWeight.bold,
        color: Colors.dark.text,
        marginBottom: Spacing.sm,
    },
    subtitle: {
        color: Colors.dark.textSecondary,
        fontSize: FontSize.md,
        marginBottom: Spacing.xl,
        lineHeight: 22,
    },
    uploadCard: {
        backgroundColor: Colors.dark.surface,
        borderRadius: BorderRadius.lg,
        padding: Spacing.xl,
        marginBottom: Spacing.xl,
        borderWidth: 1,
        borderColor: Colors.dark.border,
        alignItems: 'center',
    },
    cardHeader: {
        color: Colors.dark.text,
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        marginBottom: Spacing.sm,
    },
    cardText: {
        color: Colors.dark.textMuted,
        marginBottom: Spacing.lg,
    },
    uploadButton: {
        backgroundColor: Colors.primary,
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.round,
        width: '100%',
        alignItems: 'center',
    },
    uploadButtonDisabled: {
        backgroundColor: Colors.dark.border,
    },
    uploadButtonText: {
        color: '#FFF',
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
    },
    progressText: {
        color: Colors.primaryLight,
        marginTop: Spacing.md,
        fontSize: FontSize.sm,
    },
    resultCard: {
        backgroundColor: Colors.income + '10',
        borderColor: Colors.income + '50',
        borderWidth: 1,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        alignItems: 'center',
        marginBottom: Spacing.xl,
    },
    resultIcon: {
        fontSize: 32,
        marginBottom: Spacing.sm,
    },
    resultTitle: {
        color: Colors.income,
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        marginBottom: Spacing.sm,
    },
    resultText: {
        color: Colors.dark.textSecondary,
        textAlign: 'center',
    },
    infoBox: {
        backgroundColor: Colors.dark.surfaceLight,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
        borderLeftWidth: 4,
        borderLeftColor: Colors.primary,
    },
    infoTitle: {
        color: Colors.dark.text,
        fontWeight: FontWeight.bold,
        marginBottom: Spacing.xs,
    },
    infoText: {
        color: Colors.dark.textSecondary,
        fontSize: FontSize.sm,
        lineHeight: 20,
    }
});
