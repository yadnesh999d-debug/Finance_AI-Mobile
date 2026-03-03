import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Colors, Spacing, FontSize, FontWeight, BorderRadius } from '../styles/theme';

import storageAgent from '../agents/storageAgent';
import securityAgent from '../agents/securityAgent';
import database from '../services/database';

export default function SettingsScreen() {
    const [settings, setSettings] = useState({
        notificationsEnabled: false,
        weeklyDigestEnabled: false,
        biometricLockEnabled: false,
        autoAddSms: false,
    });

    const [stats, setStats] = useState({ sizeText: '0 KB', txnCount: 0 });

    useEffect(() => {
        loadSettings();
        loadStats();
    }, []);

    const loadSettings = async () => {
        const notifs = await storageAgent.getSetting('notificationsEnabled') === 'true';
        const weekly = await storageAgent.getSetting('weeklyDigestEnabled') === 'true';
        const bio = await storageAgent.getSetting('biometricLockEnabled') === 'true';
        const sms = await storageAgent.getSetting('autoAddSms') === 'true';

        setSettings({
            notificationsEnabled: notifs,
            weeklyDigestEnabled: weekly,
            biometricLockEnabled: bio,
            autoAddSms: sms,
        });
    };

    const loadStats = async () => {
        const data = await storageAgent.getStorageStats();
        setStats(data);
    };

    const toggleSetting = async (key, value) => {
        // Optimistic UI update
        setSettings(prev => ({ ...prev, [key]: value }));
        await storageAgent.updateSetting(key, value ? 'true' : 'false');

        // Additional logic if needed
        if (key === 'biometricLockEnabled' && value) {
            const isAvailable = await securityAgent.isBiometricAvailable();
            if (!isAvailable) {
                Alert.alert('Not Supported', 'Biometric login is not available on this device.');
                setSettings(prev => ({ ...prev, [key]: false }));
                await storageAgent.updateSetting(key, 'false');
            }
        }
    };

    const purgeData = () => {
        Alert.alert(
            'Purge All Data?',
            'This will permanently delete all your transactions, custom categories, and budgets from this device.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete Everything',
                    style: 'destructive',
                    onPress: async () => {
                        await storageAgent.purgeAllData();
                        await loadStats();
                        Alert.alert('Success', 'All financial data has been erased.');
                    }
                }
            ]
        );
    };

    const renderToggle = (label, key, desc) => (
        <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>{label}</Text>
                {desc && <Text style={styles.settingDesc}>{desc}</Text>}
            </View>
            <Switch
                value={settings[key]}
                onValueChange={(val) => toggleSetting(key, val)}
                trackColor={{ false: Colors.dark.border, true: Colors.primary }}
                thumbColor="#FFF"
            />
        </View>
    );

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.pageTitle}>Settings</Text>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Security & Privacy</Text>
                <View style={styles.card}>
                    {renderToggle('Biometric Lock', 'biometricLockEnabled', 'Require Face ID / Fingerprint on app open')}

                    <View style={styles.infoRow}>
                        <Text style={styles.infoIcon}>🔒</Text>
                        <Text style={styles.infoText}>Data never leaves your device. SQLite encryption is handled automatically.</Text>
                    </View>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Data Automation</Text>
                <View style={styles.card}>
                    {renderToggle('Auto SMS Sync (Android Only)', 'autoAddSms', 'Read and categorize bank messages in background')}
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Notifications</Text>
                <View style={styles.card}>
                    {renderToggle('Spending Alerts', 'notificationsEnabled', 'Notify on budget thresholds and spending spikes')}
                    <View style={styles.divider} />
                    {renderToggle('Weekly Digest', 'weeklyDigestEnabled', 'Get a summary every Sunday morning')}
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Storage Management</Text>
                <View style={styles.card}>
                    <View style={styles.statsRow}>
                        <View>
                            <Text style={styles.statsLabel}>Total Transactions</Text>
                            <Text style={styles.statsValue}>{stats.txnCount.toLocaleString()}</Text>
                        </View>
                        <View>
                            <Text style={styles.statsLabel}>Database Size</Text>
                            <Text style={styles.statsValue}>{stats.sizeText}</Text>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.dangerButton} onPress={purgeData}>
                        <Text style={styles.dangerButtonText}>Erase All Financial Data</Text>
                    </TouchableOpacity>
                </View>
            </View>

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
    section: {
        marginBottom: Spacing.xl,
    },
    sectionTitle: {
        fontSize: FontSize.md,
        color: Colors.dark.textMuted,
        textTransform: 'uppercase',
        fontWeight: FontWeight.bold,
        marginBottom: Spacing.sm,
        marginLeft: Spacing.sm,
    },
    card: {
        backgroundColor: Colors.dark.surface,
        borderRadius: BorderRadius.lg,
        borderWidth: 1,
        borderColor: Colors.dark.border,
        padding: Spacing.md,
    },
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: Spacing.sm,
    },
    settingTextContainer: {
        flex: 1,
        paddingRight: Spacing.lg,
    },
    settingLabel: {
        fontSize: FontSize.md,
        color: Colors.dark.text,
        fontWeight: FontWeight.medium,
    },
    settingDesc: {
        fontSize: FontSize.xs,
        color: Colors.dark.textMuted,
        marginTop: 2,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.dark.border,
        marginVertical: Spacing.sm,
    },
    infoRow: {
        flexDirection: 'row',
        marginTop: Spacing.md,
        paddingTop: Spacing.md,
        borderTopWidth: 1,
        borderTopColor: Colors.dark.border,
    },
    infoIcon: {
        marginRight: Spacing.sm,
    },
    infoText: {
        flex: 1,
        fontSize: FontSize.sm,
        color: Colors.primaryLight,
        lineHeight: 20,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: Spacing.xl,
        paddingTop: Spacing.sm,
    },
    statsLabel: {
        color: Colors.dark.textMuted,
        fontSize: FontSize.xs,
        marginBottom: 4,
        textAlign: 'center',
    },
    statsValue: {
        color: Colors.dark.text,
        fontSize: FontSize.xl,
        fontWeight: FontWeight.bold,
        textAlign: 'center',
    },
    dangerButton: {
        backgroundColor: Colors.dangerDark + '40',
        borderColor: Colors.danger,
        borderWidth: 1,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
    },
    dangerButtonText: {
        color: Colors.dangerLight,
        fontWeight: FontWeight.bold,
        fontSize: FontSize.md,
    }
});
