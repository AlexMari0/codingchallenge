import React from 'react';
import { Tag, theme } from 'antd';

export const EyebrowTag: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = theme.useToken();
  return (
    <Tag style={{
      borderRadius: 999,
      padding: '4px 14px',
      fontSize: 10,
      textTransform: 'uppercase',
      letterSpacing: '0.18em',
      fontWeight: 500,
      border: `1px solid ${token.colorBorder}`,
      background: 'rgba(255,255,255,0.05)',
      marginBottom: 20,
      display: 'inline-flex',
    }}>
      {children}
    </Tag>
  );
};
