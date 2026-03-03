// FinanceAI — Design System
// Dark-first premium theme with glassmorphism accents

export const Colors = {
  // Primary palette
  primary: '#6C63FF',
  primaryLight: '#8B83FF',
  primaryDark: '#4A42DB',

  // Accent
  accent: '#00D9FF',
  accentLight: '#33E1FF',

  // Semantic
  success: '#00E676',
  successDark: '#00C853',
  warning: '#FFB300',
  warningDark: '#FF8F00',
  danger: '#FF5252',
  dangerDark: '#D32F2F',
  dangerLight: '#FF8A80',

  // Income / Expense
  income: '#00E676',
  expense: '#FF5252',

  // Dark theme
  dark: {
    background: '#0A0A1A',
    surface: '#12122A',
    surfaceLight: '#1A1A3E',
    card: '#16163A',
    cardBorder: 'rgba(108, 99, 255, 0.15)',
    text: '#FFFFFF',
    textSecondary: '#8B8BA0',
    textMuted: '#5A5A72',
    border: 'rgba(255, 255, 255, 0.08)',
    borderLight: 'rgba(255, 255, 255, 0.04)',
    overlay: 'rgba(0, 0, 0, 0.5)',
    glass: 'rgba(18, 18, 42, 0.85)',
    glassBorder: 'rgba(108, 99, 255, 0.2)',
  },

  // Light theme
  light: {
    background: '#F5F5FA',
    surface: '#FFFFFF',
    surfaceLight: '#FAFAFE',
    card: '#FFFFFF',
    cardBorder: 'rgba(108, 99, 255, 0.1)',
    text: '#1A1A2E',
    textSecondary: '#6B6B80',
    textMuted: '#9B9BB0',
    border: 'rgba(0, 0, 0, 0.08)',
    borderLight: 'rgba(0, 0, 0, 0.04)',
    overlay: 'rgba(0, 0, 0, 0.3)',
    glass: 'rgba(255, 255, 255, 0.9)',
    glassBorder: 'rgba(108, 99, 255, 0.15)',
  },

  // Category colors
  categories: {
    Food: '#FF6B6B',
    Shopping: '#6C63FF',
    Transport: '#00D9FF',
    Travel: '#FFB300',
    Bills: '#FF5252',
    Entertainment: '#E040FB',
    Health: '#00E676',
    Education: '#448AFF',
    Investment: '#00BFA5',
    Salary: '#76FF03',
    Transfer: '#8B83FF',
    Rent: '#FF7043',
    Groceries: '#FF8A80',
    Fuel: '#FFD740',
    Insurance: '#40C4FF',
    EMI: '#EA80FC',
    Subscription: '#B388FF',
    Other: '#78909C',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
};

export const FontSize = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 22,
  xxxl: 28,
  hero: 36,
};

export const FontWeight = {
  regular: '400',
  medium: '500',
  semiBold: '600',
  bold: '700',
  extraBold: '800',
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  round: 999,
};

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  glow: {
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
};

// Helper to get theme colors based on mode
export const getTheme = (isDark = true) => isDark ? Colors.dark : Colors.light;

export default {
  Colors,
  Spacing,
  FontSize,
  FontWeight,
  BorderRadius,
  Shadow,
  getTheme,
};
