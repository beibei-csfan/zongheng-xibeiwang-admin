import type { ThemeConfig } from 'antd';
import { theme } from 'antd';

export const FONT_SANS =
  "'Noto Sans SC Variable', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";
export const FONT_DISPLAY = "'Space Grotesk Variable', 'Noto Sans SC Variable', sans-serif";
export const FONT_MONO = "'JetBrains Mono Variable', 'Noto Sans SC Variable', monospace";

export function buildTheme(dark: boolean): ThemeConfig {
  const ink = dark ? '#F4F2EC' : '#14171A';
  const surface = dark ? '#161B1F' : '#FFFFFF';
  const line = dark ? '#2A3238' : '#E5E1D8';
  return {
    algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: dark ? '#C9F24B' : '#14181B',
      colorInfo: '#2D65C8',
      colorSuccess: '#1C7C52',
      colorWarning: '#C55A22',
      colorError: '#C9382F',
      colorBgBase: dark ? '#0D1012' : '#F3F1EB',
      colorBgContainer: surface,
      colorBgElevated: surface,
      colorTextBase: ink,
      colorBorder: line,
      colorBorderSecondary: dark ? '#232A2F' : '#ECE8DF',
      borderRadius: 12,
      controlHeight: 44,
      fontFamily: FONT_SANS,
      fontSize: 14,
    },
    components: {
      Button: {
        borderRadius: 12,
        controlHeight: 44,
        fontWeight: 600,
      },
      Modal: {
        contentBg: surface,
        headerBg: surface,
        borderRadiusLG: 24,
      },
      Select: {
        optionSelectedBg: dark ? '#222A30' : '#F1EEE6',
      },
    },
  };
}
