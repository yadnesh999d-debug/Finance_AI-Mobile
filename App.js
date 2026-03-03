import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';

import database from './src/services/database';
import securityAgent from './src/agents/securityAgent';
import storageAgent from './src/agents/storageAgent';

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function init() {
      try {
        // Initialize SQLite Database
        await database.initDatabase();

        // Check if biometric is needed
        const bioEnabled = await storageAgent.getSetting('biometricLockEnabled');

        if (bioEnabled === 'true') {
          const auth = await securityAgent.authenticate();
          if (auth.success) {
            setIsAuthenticated(true);
          }
        } else {
          setIsAuthenticated(true);
        }

        setIsReady(true);
      } catch (err) {
        console.error('[App] Init Error:', err);
        setError(err.message);
      }
    }

    init();
  }, []);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Startup Error: {error}</Text>
      </View>
    );
  }

  if (!isReady || !isAuthenticated) {
    // Show premium minimal loading screen matching design
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>FinanceAI</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppNavigator />
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0A0A1A',
  },
  loadingText: {
    color: '#6C63FF',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 1,
  },
  errorText: {
    color: '#FF5252',
    padding: 20,
    textAlign: 'center',
  },
});
