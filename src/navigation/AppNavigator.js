// FinanceAI — AppNavigator
// Handles all routing and navigation logic

import React from 'react';
import { TouchableOpacity, Text } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// Import Screens
import OnboardingScreen from '../screens/OnboardingScreen';
import DashboardScreen from '../screens/DashboardScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import UploadScreen from '../screens/UploadScreen';
import AIChatScreen from '../screens/AIChatScreen';
import SuggestionsScreen from '../screens/SuggestionsScreen';
import SettingsScreen from '../screens/SettingsScreen';

import { Colors } from '../styles/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Bottom Tabs setup
function MainTabs() {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                tabBarIcon: ({ color, size }) => {
                    let icon = '📌';
                    if (route.name === 'Dashboard') icon = '📊';
                    else if (route.name === 'Transactions') icon = '💸';
                    else if (route.name === 'Add') icon = '➕';
                    else if (route.name === 'Chat') icon = '🤖';
                    else if (route.name === 'Suggestions') icon = '💡';

                    return <Text style={{ fontSize: size - 4 }}>{icon}</Text>;
                },
                tabBarActiveTintColor: Colors.primary,
                tabBarInactiveTintColor: 'gray',
                tabBarStyle: {
                    backgroundColor: Colors.dark.surface,
                    borderTopColor: Colors.dark.border,
                    paddingBottom: 5,
                },
                headerStyle: {
                    backgroundColor: Colors.dark.background,
                },
                headerTintColor: Colors.dark.text,
            })}
        >
            <Tab.Screen name="Dashboard" component={DashboardScreen} />
            <Tab.Screen name="Transactions" component={TransactionsScreen} options={{ title: 'All Txns' }} />
            <Tab.Screen name="Add" component={UploadScreen} options={{ title: 'Upload' }} />
            <Tab.Screen name="Chat" component={AIChatScreen} />
            <Tab.Screen name="Suggestions" component={SuggestionsScreen} options={{ title: 'Insights' }} />
        </Tab.Navigator>
    );
}

// Root Navigator
export default function AppNavigator() {
    const [isReady, setIsReady] = React.useState(false);
    const [initialRoute, setInitialRoute] = React.useState('Onboarding');

    // We will load user settings (like whether they finished onboarding) in App.js or here
    React.useEffect(() => {
        // Simulated check for now
        setTimeout(() => setIsReady(true), 500);
    }, []);

    if (!isReady) return null; // Let App.js show Splash screen

    const MyTheme = {
        ...DarkTheme,
        colors: {
            ...DarkTheme.colors,
            background: Colors.dark.background,
            card: Colors.dark.surface,
            text: Colors.dark.text,
            border: Colors.dark.border,
            primary: Colors.primary,
        },
    };

    return (
        <NavigationContainer theme={MyTheme}>
            <Stack.Navigator
                initialRouteName={initialRoute}
                screenOptions={{
                    headerStyle: { backgroundColor: Colors.dark.background },
                    headerTintColor: Colors.dark.text,
                }}
            >
                <Stack.Screen
                    name="Onboarding"
                    component={OnboardingScreen}
                    options={{ headerShown: false }}
                />
                <Stack.Screen
                    name="MainTabs"
                    component={MainTabs}
                    options={({ navigation }) => ({
                        headerShown: false, // Tabs have their own headers
                    })}
                />
                <Stack.Screen
                    name="Settings"
                    component={SettingsScreen}
                    options={{ presentation: 'modal' }}
                />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
