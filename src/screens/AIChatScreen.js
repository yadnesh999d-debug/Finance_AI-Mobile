import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, StyleSheet, ActivityIndicator } from 'react-native';
import { Colors, Spacing, FontSize, FontWeight, BorderRadius } from '../styles/theme';
import llmService from '../services/llmService';

const SUGGESTED_QUESTIONS = [
    "How much did I spend this month?",
    "What is my savings rate?",
    "Show my top 3 expenses",
    "How can I improve my financial health?",
];

export default function AIChatScreen() {
    const [messages, setMessages] = useState([
        { id: 'start', text: 'Hi! I am FinanceAI, your local on-device financial assistant. I analyze your spending securely without sending any data to the cloud. Ask me anything about your finances!', isUser: false },
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const flatListRef = useRef(null);

    useEffect(() => {
        // Model initialized in background by App.js or similar
        if (!llmService.isReady && !llmService.isLoading) {
            // Use fallback if LLM model not requested
        }
    }, []);

    const sendMessage = async (text) => {
        if (!text.trim()) return;

        const userMsg = { id: Date.now().toString(), text, isUser: true };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsTyping(true);

        try {
            const response = await llmService.chat(text);
            setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), text: response, isUser: false }]);
        } catch (e) {
            setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), text: "I'm sorry, I'm having trouble analyzing your data right now.", isUser: false }]);
        } finally {
            setIsTyping(false);
        }
    };

    const renderBubble = ({ item }) => {
        const isUser = item.isUser;
        return (
            <View style={[styles.bubbleContainer, isUser ? styles.userContainer : styles.aiContainer]}>
                <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
                    <Text style={[styles.bubbleText, isUser ? styles.userText : styles.aiText]}>{item.text}</Text>
                </View>
            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
            <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={item => item.id}
                renderItem={renderBubble}
                contentContainerStyle={styles.listContent}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            />

            {isTyping && (
                <View style={styles.typingContainer}>
                    <ActivityIndicator size="small" color={Colors.primary} />
                    <Text style={styles.typingText}>FinanceAI is thinking...</Text>
                </View>
            )}

            {/* Suggested Questions */}
            {messages.length === 1 && (
                <View style={styles.suggestionsContainer}>
                    {SUGGESTED_QUESTIONS.map((q, idx) => (
                        <TouchableOpacity key={idx} style={styles.suggestionChip} onPress={() => sendMessage(q)}>
                            <Text style={styles.suggestionText}>{q}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    placeholder="Ask about your finances..."
                    placeholderTextColor={Colors.dark.textMuted}
                    value={input}
                    onChangeText={setInput}
                    onSubmitEditing={() => sendMessage(input)}
                    returnKeyType="send"
                />
                <TouchableOpacity
                    style={[styles.sendButton, !input.trim() && styles.sendButtonDisabled]}
                    onPress={() => sendMessage(input)}
                    disabled={!input.trim()}
                >
                    <Text style={styles.sendIcon}>➤</Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.dark.background,
    },
    listContent: {
        padding: Spacing.md,
        paddingBottom: Spacing.xl,
    },
    bubbleContainer: {
        marginBottom: Spacing.md,
        maxWidth: '80%',
    },
    userContainer: {
        alignSelf: 'flex-end',
    },
    aiContainer: {
        alignSelf: 'flex-start',
    },
    bubble: {
        padding: Spacing.md,
        borderRadius: BorderRadius.lg,
    },
    userBubble: {
        backgroundColor: Colors.primary,
        borderBottomRightRadius: 0,
    },
    aiBubble: {
        backgroundColor: Colors.dark.surface,
        borderWidth: 1,
        borderColor: Colors.dark.border,
        borderBottomLeftRadius: 0,
    },
    bubbleText: {
        fontSize: FontSize.md,
        lineHeight: 22,
    },
    userText: {
        color: '#FFF',
    },
    aiText: {
        color: Colors.dark.text,
    },
    typingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
    },
    typingText: {
        color: Colors.dark.textMuted,
        marginLeft: Spacing.sm,
        fontSize: FontSize.sm,
        fontStyle: 'italic',
    },
    suggestionsContainer: {
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    suggestionChip: {
        backgroundColor: Colors.dark.surface,
        borderWidth: 1,
        borderColor: Colors.primary + '40',
        borderRadius: BorderRadius.round,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        marginRight: Spacing.sm,
        marginBottom: Spacing.sm,
    },
    suggestionText: {
        color: Colors.primaryLight,
        fontSize: FontSize.sm,
    },
    inputContainer: {
        flexDirection: 'row',
        padding: Spacing.md,
        backgroundColor: Colors.dark.surface,
        borderTopWidth: 1,
        borderTopColor: Colors.dark.border,
    },
    input: {
        flex: 1,
        backgroundColor: Colors.dark.background,
        color: Colors.dark.text,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.md,
        fontSize: FontSize.md,
    },
    sendButton: {
        width: 48,
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.md,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: Spacing.sm,
    },
    sendButtonDisabled: {
        backgroundColor: Colors.dark.border,
    },
    sendIcon: {
        color: '#FFF',
        fontSize: FontSize.lg,
    },
});
