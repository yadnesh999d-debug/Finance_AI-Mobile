// FinanceAI — SecurityAgent
// Biometric authentication, auto-lock, and data protection

import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

class SecurityAgent {
    constructor() {
        this._isLocked = false;
        this._lastActivity = Date.now();
        this._lockTimeout = 30000; // 30 seconds default
    }

    // ─── BIOMETRIC AUTHENTICATION ─────────────────────────────────

    async isBiometricAvailable() {
        try {
            const compatible = await LocalAuthentication.hasHardwareAsync();
            const enrolled = await LocalAuthentication.isEnrolledAsync();
            return compatible && enrolled;
        } catch {
            return false;
        }
    }

    async getBiometricType() {
        try {
            const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
            if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
                return 'Face ID';
            }
            if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
                return 'Fingerprint';
            }
            return 'Biometric';
        } catch {
            return null;
        }
    }

    async authenticate(reason = 'Verify your identity to access FinanceAI') {
        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: reason,
                cancelLabel: 'Cancel',
                disableDeviceFallback: false, // Allow PIN as fallback
                fallbackLabel: 'Use PIN',
            });

            if (result.success) {
                this._isLocked = false;
                this._lastActivity = Date.now();
            }

            return result;
        } catch (error) {
            console.warn('[SecurityAgent] Auth error:', error);
            return { success: false, error: error.message };
        }
    }

    // ─── AUTO-LOCK ────────────────────────────────────────────────

    get isLocked() {
        return this._isLocked;
    }

    /**
     * Call this on every user interaction to reset the auto-lock timer
     */
    recordActivity() {
        this._lastActivity = Date.now();
    }

    /**
     * Check if the app should be locked based on inactivity
     */
    shouldLock() {
        if (this._lockTimeout <= 0) return false;
        return (Date.now() - this._lastActivity) > this._lockTimeout;
    }

    lock() {
        this._isLocked = true;
    }

    unlock() {
        this._isLocked = false;
        this._lastActivity = Date.now();
    }

    setLockTimeout(ms) {
        this._lockTimeout = ms;
    }

    // ─── SECURE STORAGE ───────────────────────────────────────────

    async secureSet(key, value) {
        try {
            await SecureStore.setItemAsync(key, String(value));
        } catch (error) {
            console.warn('[SecurityAgent] SecureStore set error:', error);
        }
    }

    async secureGet(key) {
        try {
            return await SecureStore.getItemAsync(key);
        } catch (error) {
            console.warn('[SecurityAgent] SecureStore get error:', error);
            return null;
        }
    }

    async secureDelete(key) {
        try {
            await SecureStore.deleteItemAsync(key);
        } catch (error) {
            console.warn('[SecurityAgent] SecureStore delete error:', error);
        }
    }

    // ─── DATA PROTECTION ─────────────────────────────────────────

    /**
     * Sanitize data before any potential display/export
     * Masks account numbers, card numbers, etc.
     */
    sanitize(text) {
        if (!text) return text;
        return text
            .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '****-****-****-$4') // Card numbers
            .replace(/\b\d{10,16}\b/g, (match) => '*'.repeat(match.length - 4) + match.slice(-4)) // Account numbers
            .replace(/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '****$&'.slice(-4)); // IFSC codes
    }

    /**
     * Verify no URLs are being called externally
     */
    isUrlAllowed(url) {
        // Only allow local/localhost connections (for on-device LLM)
        const allowed = [
            /^https?:\/\/localhost/i,
            /^https?:\/\/127\.0\.0\.1/i,
            /^https?:\/\/10\.\d+\.\d+\.\d+/i,    // Local network
            /^https?:\/\/192\.168\.\d+\.\d+/i,    // Local network
        ];
        return allowed.some(pattern => pattern.test(url));
    }
}

export default new SecurityAgent();
