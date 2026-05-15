import React, { useState } from 'react';
import { Button, Drawer, Typography } from 'antd';
import { useTodo } from '../context/TodoContext';
import { TagsOutlined } from '@ant-design/icons';

interface FloatingNavProps {
  onManageCategories: () => void;
}

export const FloatingNav: React.FC<FloatingNavProps> = ({ onManageCategories }) => {
  const [open, setOpen] = useState(false);
  const { categories, setFilters } = useTodo();

  const handleNavClick = (categoryId: string) => {
    setFilters({ category_id: categoryId, page: 1 });
    setOpen(false);
  };

  return (
    <>
      <div style={{
        position: 'fixed',
        top: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 100,
        background: 'rgba(5,5,5,0.7)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        border: '1px solid rgba(255,255,255,0.10)',
        borderRadius: 999,
        padding: '10px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        whiteSpace: 'nowrap',
      }}>
        <div style={{ fontWeight: 800, letterSpacing: '-0.02em', paddingRight: 12 }}>
          <span style={{ color: '#a78bfa' }}>Industrix</span>
        </div>

        <Button
          type="text"
          size="small"
          icon={<TagsOutlined />}
          onClick={() => { onManageCategories(); setOpen(false); }}
          style={{ borderRadius: 999, fontSize: 12, color: 'rgba(255,255,255,0.6)' }}
        >
          Categories
        </Button>

        <Button
          type="text"
          shape="circle"
          onClick={() => setOpen(o => !o)}
          className={`hamburger-btn ${open ? 'is-open' : ''}`}
          icon={
            <div className="hamburger-lines">
              <span /><span />
            </div>
          }
        />
      </div>

      <Drawer
        open={open}
        placement="top"
        height="100dvh"
        closable={false}
        styles={{
          mask: { backdropFilter: 'blur(32px)', background: 'rgba(0,0,0,0.85)' },
          body: { display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16, padding: 48 },
          wrapper: { boxShadow: 'none' },
        }}
        onClose={() => setOpen(false)}
      >
        {/* Close button */}
        <button
          onClick={() => setOpen(false)}
          style={{
            position: 'absolute',
            top: 32,
            right: 32,
            background: 'rgba(255,255,255,0.07)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '50%',
            width: 48,
            height: 48,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'rgba(255,255,255,0.6)',
            fontSize: 20,
            lineHeight: 1,
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(255,255,255,0.14)';
            e.currentTarget.style.color = '#fff';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
            e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
          }}
          aria-label="Close menu"
        >
          ✕
        </button>

        {/* All Tasks */}
        <div className="nav-item-reveal" style={{ animationDelay: '0ms' }}>
          <Typography.Title
            level={2}
            style={{ margin: 0, cursor: 'pointer' }}
            onClick={() => handleNavClick('')}
          >
            All Tasks
          </Typography.Title>
        </div>

        {/* Dynamic categories from context */}
        {categories.map((cat, i) => (
          <div key={cat.id} className="nav-item-reveal" style={{ animationDelay: `${(i + 1) * 80}ms` }}>
            <Typography.Title
              level={2}
              style={{ margin: 0, cursor: 'pointer' }}
              onClick={() => handleNavClick(String(cat.id))}
            >
              <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: cat.color, marginRight: 14, verticalAlign: 'middle' }} />
              {cat.name}
            </Typography.Title>
          </div>
        ))}

        {/* Manage Categories */}
        <div className="nav-item-reveal" style={{ animationDelay: `${(categories.length + 1) * 80}ms` }}>
          <Typography.Title
            level={2}
            style={{ margin: 0, cursor: 'pointer', color: '#a78bfa' }}
            onClick={() => { onManageCategories(); setOpen(false); }}
          >
            Manage Categories
          </Typography.Title>
        </div>
      </Drawer>
    </>
  );
};
