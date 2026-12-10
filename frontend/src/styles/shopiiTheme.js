import { createTheme } from '@mui/material/styles';

export const shopiiColors = {
  primary: '#1456a3',
  primaryDark: '#0e437f',
  tint: '#edf4fb',
  ink: '#152538',
  muted: '#536375',
  line: '#dce3ea',
  canvas: '#f5f7f9',
  surface: '#ffffff',
};

export const shopiiPalette = {
  primary: { main: shopiiColors.primary, dark: shopiiColors.primaryDark },
  text: { primary: shopiiColors.ink, secondary: shopiiColors.muted },
  background: { default: shopiiColors.canvas, paper: shopiiColors.surface },
  divider: shopiiColors.line,
};

export const shopiiGlobalStyles = {
  ':root': {
    '--shopii-primary': shopiiColors.primary,
    '--shopii-primary-dark': shopiiColors.primaryDark,
    '--shopii-tint': shopiiColors.tint,
    '--shopii-ink': shopiiColors.ink,
    '--shopii-muted': shopiiColors.muted,
    '--shopii-line': shopiiColors.line,
    '--shopii-canvas': shopiiColors.canvas,
  },
};

export const shopiiFontFamily = 'var(--app-font)';

export const shopiiTheme = createTheme({
  palette: shopiiPalette,
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: shopiiFontFamily,
    button: { textTransform: 'none', fontWeight: 650 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiButtonBase: {
      styleOverrides: {
        root: { '&.Mui-focusVisible': { outline: `2px solid ${shopiiColors.primary}`, outlineOffset: 2 } },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { backgroundColor: shopiiColors.surface } },
    },
  },
});
