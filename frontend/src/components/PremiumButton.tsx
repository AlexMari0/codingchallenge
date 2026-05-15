import React from 'react';
import { Button } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';

interface PremiumButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  icon?: React.ReactNode;
  type?: 'primary' | 'default' | 'dashed' | 'link' | 'text';
  htmlType?: 'button' | 'submit' | 'reset';
  className?: string;
  style?: React.CSSProperties;
}

export const PremiumButton: React.FC<PremiumButtonProps> = ({ children, onClick, icon, type = 'primary', htmlType, className = '', style }) => {
  return (
    <Button
      type={type}
      size="large"
      shape="round"
      onClick={onClick}
      htmlType={htmlType}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        paddingInline: '16px 8px', // Right padding tight for icon
        height: 52,
        fontSize: 15,
        fontWeight: 500,
        transition: `all 0.25s cubic-bezier(0.32, 0.72, 0, 1)`,
        ...style
      }}
      className={`premium-btn ${className}`}
    >
      <span style={{ paddingLeft: 8 }}>{children}</span>
      <span style={{
        width: 36,
        height: 36,
        borderRadius: '50%',
        background: type === 'primary' ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.1)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: `transform 0.25s cubic-bezier(0.32, 0.72, 0, 1)`,
      }} className="premium-btn-icon">
        {icon || <ArrowRightOutlined style={{ fontSize: 12 }} />}
      </span>
    </Button>
  );
};
