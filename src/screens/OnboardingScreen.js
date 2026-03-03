import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Dimensions } from 'react-native';
import { Colors, Spacing, FontSize, FontWeight, BorderRadius } from '../styles/theme';

import storageAgent from '../agents/storageAgent';
import smsAgent from '../agents/smsAgent';
import notificationAgent from '../agents/notificationAgent';
import securityAgent from '../agents/securityAgent';

const { width } = Dimensions.get('window');

const SLIDES = [
    {
        key: '1',
        title: 'Your Private Financial AI',
        text: 'FinanceAI analyzes your spending completely offline. Your data never leaves this device, ensuring 100% privacy.',
        icon: '🛡️',
    },
    {
        key: '2',
        title: 'Smart Categorization',
        text: 'Automatically categorizes your SMS and PDF bank statements into organized buckets to give you clear visibility.',
        icon: '📊',
    },
    {
        key: '3',
        title: 'Intelligent Suggestions',
        text: 'Local AI detects spending spikes, recurring charges, and budgets to help you save more money effortlessly.',
        icon: '💡',
    }
];

export default function OnboardingScreen({ navigation }) {
    const [slide, setSlide] = useState(0);

    const handleNext = () => {
        if (slide < SLIDES.length - 1) {
            setSlide(s => s + 1);
        } else {
            finishOnboarding();
        }
    };

    const finishOnboarding = async () => {
        try {
            // Setup Notifications
            await notificationAgent.initialize();
            await storageAgent.updateSetting('notificationsEnabled', 'true');
            await storageAgent.updateSetting('weeklyDigestEnabled', 'true');

            // Setup Biometrics
            const bioSupported = await securityAgent.isBiometricAvailable();
            if (bioSupported) {
                await storageAgent.updateSetting('biometricLockEnabled', 'true');
            }

            // Android SMS permissions
            if (Platform.OS === 'android') {
                const smsGranted = await smsAgent.requestPermission();
                if (smsGranted) {
                    await storageAgent.updateSetting('autoAddSms', 'true');
                }
            }

            // Mark onboarding complete
            await storageAgent.updateSetting('onboardingCompleted', 'true');

            // Navigate to Main App
            navigation.replace('MainTabs');
        } catch (e) {
            console.warn('Onboarding Error:', e);
            // Fallback navigation
            navigation.replace('MainTabs');
        }
    };

    const currentSlide = SLIDES[slide];

    return (
        <View style={styles.container}>
            {/* Decorative Background Elements */}
            <View style={styles.blurCircleTop} />
            <View style={styles.blurCircleBottom} />

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.iconContainer}>
                    <Text style={styles.icon}>{currentSlide.icon}</Text>
                </View>

                <View style={styles.textContainer}>
                    <Text style={styles.title}>{currentSlide.title}</Text>
                    <Text style={styles.description}>{currentSlide.text}</Text>
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <View style={styles.pagination}>
                    {SLIDES.map((_, i) => (
                        <View
                            key={i}
                            style={[
                                styles.dot,
                                i === slide ? styles.dotActive : styles.dotInactive
                            ]}
                        />
                    ))}
                </View>

                <TouchableOpacity
                    style={styles.button}
                    onPress={handleNext}
                    activeOpacity={0.8}
                >
                    <Text style={styles.buttonText}>
                        {slide === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
    },
    blurCircleTop: {
        position: 'absolute',
        top: -100,
        right: -50,
        width: width * 0.8,
        height: width * 0.8,
        borderRadius: width * 0.4,
        backgroundColor: Colors.primary + '15',
    },
    blurCircleBottom: {
        position: 'absolute',
        bottom: -100,
        left: -50,
        width: width * 0.8,
        height: width * 0.8,
        borderRadius: width * 0.4,
        backgroundColor: Colors.income + '10',
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: Spacing.xl,
    },
    iconContainer: {
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: Colors.dark.surface,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 40,
        borderWidth: 1,
        borderColor: Colors.dark.border,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
    },
    icon: {
        fontSize: 72,
    },
    textContainer: {
        alignItems: 'center',
    },
    title: {
        fontSize: FontSize.xxl,
        fontWeight: FontWeight.bold,
        color: Colors.dark.text,
        marginBottom: Spacing.md,
        textAlign: 'center',
    },
    description: {
        fontSize: FontSize.md,
        color: Colors.dark.textSecondary,
        textAlign: 'center',
        lineHeight: 24,
        paddingHorizontal: Spacing.sm,
    },
    footer: {
        padding: Spacing.xl,
        paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
    },
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: Spacing.xl,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginHorizontal: 5,
    },
    dotActive: {
        backgroundColor: Colors.primary,
        width: 24,
    },
    dotInactive: {
        backgroundColor: Colors.dark.border,
    },
    button: {
        backgroundColor: Colors.primary,
        paddingVertical: Spacing.lg,
        borderRadius: BorderRadius.round,
        alignItems: 'center',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    buttonText: {
        color: '#FFF',
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
    },
});
