import React from 'react';
import { Card, theme } from 'antd';

interface PremiumCardProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}

export const PremiumCard: React.FC<PremiumCardProps> = ({ children, style, className }) => {
  const { token } = theme.useToken();

  return (
    <div
      className={className}
      style={{
        background: 'rgba(255,255,255,0.04)',
        borderRadius: 32,
        padding: 6,
        boxShadow: `0 0 0 1px rgba(255,255,255,0.08), 0 2px 40px rgba(0,0,0,0.4)`,
        height: '100%',
        ...style,
      }}
    >
      <Card
        bordered={false}
        style={{
          borderRadius: 26,
          background: token.colorBgContainer,
          boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.08)',
          height: '100%',
        }}
        styles={{
          body: { padding: token.paddingLG, height: '100%', display: 'flex', flexDirection: 'column' }
        }}
      >
        {children}
      </Card>
    </div>
  );
};
