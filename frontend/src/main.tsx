import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider, theme, App as AntdApp } from 'antd';
import App from './App.tsx';
import './index.css';

const premiumTheme = {
  algorithm: theme.darkAlgorithm,
  token: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: 15,
    lineHeight: 1.65,
    colorPrimary: '#a78bfa',
    colorBgBase: '#050505',
    colorBgContainer: '#0f0f0f',
    colorBgElevated: '#161616',
    colorBorder: 'rgba(255,255,255,0.08)',
    colorText: 'rgba(255,255,255,0.88)',
    colorTextSecondary: 'rgba(255,255,255,0.45)',
    borderRadius: 16,
    borderRadiusLG: 24,
    borderRadiusSM: 10,
    boxShadow: '0 2px 40px rgba(0,0,0,0.4), 0 1px 0 rgba(255,255,255,0.04) inset',
    boxShadowSecondary: '0 1px 20px rgba(0,0,0,0.25)',
    padding: 20,
    paddingLG: 32,
    paddingXL: 48,
    marginLG: 32,
    marginXL: 48,
    motionDurationSlow: '0.4s',
    motionDurationMid: '0.25s',
    motionEaseInOut: 'cubic-bezier(0.32, 0.72, 0, 1)',
    motionEaseOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
  components: {
    Card: {
      colorBgContainer: '#111111',
      borderRadiusLG: 28,
      paddingLG: 28,
      boxShadowTertiary: 'none',
    },
    Button: {
      borderRadius: 999,
      paddingInline: 24,
      controlHeight: 44,
      controlHeightLG: 52,
      fontWeight: 500,
    },
    Input: {
      borderRadius: 14,
      controlHeight: 48,
      fontSize: 14,
      colorBgContainer: 'rgba(255,255,255,0.04)',
      colorBorder: 'rgba(255,255,255,0.10)',
      hoverBorderColor: 'rgba(255,255,255,0.25)',
    },
    Select: {
      borderRadius: 14,
      controlHeight: 48,
      fontSize: 14,
      colorBgContainer: 'rgba(255,255,255,0.04)',
      colorBorder: 'rgba(255,255,255,0.10)',
    },
    Typography: {
      titleMarginBottom: '0.3em',
      titleMarginTop: 0,
    },
    Menu: {
      itemBorderRadius: 10,
      itemMarginInline: 6,
      subMenuItemBorderRadius: 8,
    },
  },
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider theme={premiumTheme}>
      <AntdApp>
        <App />
      </AntdApp>
    </ConfigProvider>
  </React.StrictMode>,
);
