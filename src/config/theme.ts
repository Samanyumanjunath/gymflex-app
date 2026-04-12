import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

// GymFlex brand palette
const colors = {
  primary: '#00C853',       // Electric green — energy, action
  secondary: '#FF6D00',     // Orange — warmth, motivation
  background: '#0A0A0A',    // Near-black background
  surface: '#1A1A1A',       // Card surface
  surfaceVariant: '#2A2A2A',
  onPrimary: '#FFFFFF',
  onBackground: '#FFFFFF',
  onSurface: '#E0E0E0',
  outline: '#3A3A3A',
  error: '#CF6679',
};

export const AppTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: colors.primary,
    secondary: colors.secondary,
    background: colors.background,
    surface: colors.surface,
    surfaceVariant: colors.surfaceVariant,
    onPrimary: colors.onPrimary,
    onBackground: colors.onBackground,
    onSurface: colors.onSurface,
    outline: colors.outline,
    error: colors.error,
  },
};

export const brandColors = colors;
