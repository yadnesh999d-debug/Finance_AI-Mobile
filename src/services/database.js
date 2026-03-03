// FinanceAI — SQLite Database Service
// Handles schema creation, migrations, and raw queries

import * as SQLite from 'expo-sqlite';

let db = null;

/**
 * Initialize the database with all tables
 */
export async function initDatabase() {
    if (db) return db;

    db = await SQLite.openDatabaseAsync('financeai.db');

    // Enable WAL mode for better performance
    await db.execAsync('PRAGMA journal_mode = WAL;');

    // Create tables
    await db.execAsync(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      category TEXT DEFAULT 'Other',
      account_type TEXT DEFAULT 'unknown',
      source TEXT DEFAULT 'manual',
      source_file TEXT,
      fingerprint TEXT UNIQUE,
      merchant TEXT,
      currency TEXT DEFAULT 'INR',
      notes TEXT,
      is_recurring INTEGER DEFAULT 0,
      recurring_group TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS uploads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      file_type TEXT NOT NULL,
      file_size INTEGER,
      file_hash TEXT UNIQUE,
      transaction_count INTEGER DEFAULT 0,
      duplicate_count INTEGER DEFAULT 0,
      account_type TEXT,
      status TEXT DEFAULT 'completed',
      error_message TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      monthly_limit REAL NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(category)
    );

    CREATE TABLE IF NOT EXISTS monthly_trends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      month TEXT NOT NULL,
      year INTEGER NOT NULL,
      total_income REAL DEFAULT 0,
      total_expense REAL DEFAULT 0,
      category_breakdown TEXT,
      transaction_count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(month, year)
    );

    CREATE TABLE IF NOT EXISTS notification_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      data TEXT,
      sent_at TEXT DEFAULT (datetime('now')),
      read INTEGER DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
    CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
    CREATE INDEX IF NOT EXISTS idx_transactions_fingerprint ON transactions(fingerprint);
    CREATE INDEX IF NOT EXISTS idx_transactions_account_type ON transactions(account_type);
    CREATE INDEX IF NOT EXISTS idx_transactions_source ON transactions(source);
  `);

    // Insert default settings if not exist
    const defaultSettings = [
        ['currency', 'INR'],
        ['dateFormat', 'DD/MM/YYYY'],
        ['isDarkMode', 'true'],
        ['biometricEnabled', 'false'],
        ['autoLockTimeout', '30000'],
        ['notificationsEnabled', 'true'],
        ['spikeThreshold', '2.0'],
        ['budgetAlertThreshold', '0.8'],
        ['weeklyDigestEnabled', 'true'],
        ['monthlyReportEnabled', 'true'],
        ['lastSmsSync', ''],
        ['onboardingCompleted', 'false'],
    ];

    for (const [key, value] of defaultSettings) {
        await db.runAsync(
            'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
            [key, value]
        );
    }

    console.log('[Database] Initialized successfully');
    return db;
}

/**
 * Get database instance
 */
export function getDatabase() {
    if (!db) throw new Error('Database not initialized. Call initDatabase() first.');
    return db;
}

/**
 * Close the database
 */
export async function closeDatabase() {
    if (db) {
        await db.closeAsync();
        db = null;
    }
}

export default { initDatabase, getDatabase, closeDatabase };
