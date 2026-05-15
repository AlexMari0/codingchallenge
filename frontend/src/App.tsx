import React, { useEffect, useState } from 'react';
import { Row, Col, Typography, Input, Select, Pagination, Space, Checkbox, Drawer, Form, DatePicker, message, Modal, Button, Popconfirm, Tag, ColorPicker } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, TagsOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

import { TodoProvider, useTodo } from './context/TodoContext';
import { PremiumCard } from './components/PremiumCard';
import { PremiumButton } from './components/PremiumButton';
import { EyebrowTag } from './components/EyebrowTag';
import { FloatingNav } from './components/FloatingNav';
import type { Todo, Category } from './types';

const { Title, Text } = Typography;
const { Search } = Input;

// Helper hook for scroll reveals
const useScrollReveal = () => {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          observer.unobserve(e.target);
        }
      }),
      { threshold: 0.1 }
    );
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  });
};

// ─── Category Management Modal ─────────────────────────────────────────────────
const CategoryModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { categories, createCategory, updateCategory, deleteCategory } = useTodo();
  const [form] = Form.useForm();
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [color, setColor] = useState('#6366f1');

  const handleSubmit = async (values: any) => {
    const payload = { name: values.name, color };
    if (editingCategory) {
      await updateCategory(editingCategory.id, payload);
      message.success('Category updated!');
    } else {
      await createCategory(payload);
      message.success('Category created!');
    }
    form.resetFields();
    setEditingCategory(null);
    setColor('#6366f1');
  };

  const startEdit = (cat: Category) => {
    setEditingCategory(cat);
    setColor(cat.color);
    form.setFieldsValue({ name: cat.name });
  };

  const handleDelete = async (id: number) => {
    await deleteCategory(id);
    message.success('Category deleted!');
  };

  const handleCancel = () => {
    form.resetFields();
    setEditingCategory(null);
    setColor('#6366f1');
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={<span style={{ fontWeight: 700, fontSize: 18 }}>Manage Categories</span>}
      footer={null}
      width={560}
      styles={{ content: { background: '#111', border: '1px solid rgba(255,255,255,0.1)' }, header: { background: '#111', borderBottom: '1px solid rgba(255,255,255,0.08)' } }}
    >
      {/* Create / Edit Form */}
      <Form form={form} layout="inline" onFinish={handleSubmit} style={{ marginBottom: 24, marginTop: 16, gap: 8, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <Form.Item name="name" rules={[{ required: true, message: 'Name required' }]} style={{ flex: 1, minWidth: 160, marginBottom: 0 }}>
          <Input placeholder="Category name" size="large" />
        </Form.Item>
        <Form.Item style={{ marginBottom: 0 }}>
          <ColorPicker value={color} onChange={(c) => setColor(c.toHexString())} size="large" />
        </Form.Item>
        <Form.Item style={{ marginBottom: 0 }}>
          <Button type="primary" htmlType="submit" size="large" icon={editingCategory ? <EditOutlined /> : <PlusOutlined />}>
            {editingCategory ? 'Update' : 'Add'}
          </Button>
          {editingCategory && (
            <Button size="large" onClick={handleCancel} style={{ marginLeft: 8 }}>Cancel</Button>
          )}
        </Form.Item>
      </Form>

      {/* Category List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {categories.length === 0 && (
          <Text type="secondary">No categories yet. Create one above.</Text>
        )}
        {categories.map(cat => (
          <div key={cat.id} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: '10px 16px',
            border: '1px solid rgba(255,255,255,0.07)'
          }}>
            <Space>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: cat.color }} />
              <Text strong>{cat.name}</Text>
            </Space>
            <Space>
              <Button type="text" icon={<EditOutlined />} size="small" onClick={() => startEdit(cat)} />
              <Popconfirm title="Delete this category?" onConfirm={() => handleDelete(cat.id)} okText="Delete" okButtonProps={{ danger: true }}>
                <Button type="text" danger icon={<DeleteOutlined />} size="small" />
              </Popconfirm>
            </Space>
          </div>
        ))}
      </div>
    </Modal>
  );
};

// ─── Edit Todo Drawer ──────────────────────────────────────────────────────────
const EditTodoDrawer: React.FC<{
  todo: Todo | null;
  categories: Category[];
  onClose: () => void;
  onSave: (id: number, values: Partial<Todo>) => void;
}> = ({ todo, categories, onClose, onSave }) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (todo) {
      form.setFieldsValue({
        title: todo.title,
        description: todo.description,
        category_id: todo.category_id,
        priority: todo.priority,
        due_date: todo.due_date ? dayjs(todo.due_date) : null,
        completed: todo.completed,
      });
    }
  }, [todo, form]);

  const onFinish = async (values: any) => {
    if (!todo) return;
    await onSave(todo.id, {
      ...values,
      due_date: values.due_date ? values.due_date.toISOString() : null,
    });
    message.success('Todo updated!');
    onClose();
  };

  return (
    <Drawer
      title="Edit Task"
      placement="right"
      onClose={onClose}
      open={!!todo}
      size="large"
      styles={{ body: { padding: 32 } }}
    >
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Form.Item name="title" label="Title" rules={[{ required: true }]}>
          <Input size="large" />
        </Form.Item>
        <Form.Item name="description" label="Description">
          <Input.TextArea rows={4} />
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="category_id" label="Category">
              <Select size="large" allowClear options={categories.map(c => ({ label: c.name, value: c.id }))} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="priority" label="Priority">
              <Select size="large" options={[{ label: 'High', value: 'high' }, { label: 'Medium', value: 'medium' }, { label: 'Low', value: 'low' }]} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="due_date" label="Due Date">
          <DatePicker size="large" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="completed" label="Status" valuePropName="checked">
          <Checkbox>Mark as Completed</Checkbox>
        </Form.Item>
        <Form.Item style={{ marginTop: 32 }}>
          <PremiumButton htmlType="submit" style={{ width: '100%', justifyContent: 'center' }}>
            Save Changes
          </PremiumButton>
        </Form.Item>
      </Form>
    </Drawer>
  );
};

// ─── Priority Dot ──────────────────────────────────────────────────────────────
const PriorityDot: React.FC<{ priority: string }> = ({ priority }) => (
  <div style={{
    width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
    background: priority === 'high' ? '#ef4444' : priority === 'medium' ? '#eab308' : '#22c55e'
  }} />
);

// ─── Main App ──────────────────────────────────────────────────────────────────
const TodoApp = () => {
  useScrollReveal();
  const { todos, categories, pagination, loading, filters, setFilters, createTodo, updateTodo, deleteTodo, toggleComplete } = useTodo();
  const [createDrawerOpen, setCreateDrawerOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [createForm] = Form.useForm();

  const handleSearch = (value: string) => setFilters({ search: value, page: 1 });
  const handlePageChange = (page: number) => setFilters({ page });

  const onCreateFinish = async (values: any) => {
    await createTodo({
      ...values,
      due_date: values.due_date ? values.due_date.toISOString() : null
    });
    message.success('Todo created!');
    setCreateDrawerOpen(false);
    createForm.resetFields();
  };

  const handleDelete = async (id: number) => {
    await deleteTodo(id);
    message.success('Todo deleted!');
  };

  const handleUpdate = async (id: number, values: Partial<Todo>) => {
    await updateTodo(id, values);
  };

  return (
    <>
      <FloatingNav onManageCategories={() => setCategoryModalOpen(true)} />
      <div style={{ maxWidth: 1240, margin: '0 auto', padding: '120px 32px 64px 32px' }}>
        <Row gutter={[0, 48]}>
          <Col span={24}>
            <div className="reveal">
              <EyebrowTag>Task Management</EyebrowTag>
              <Title level={1} style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', lineHeight: 1.1, letterSpacing: '-0.02em', marginBottom: 24 }}>
                Cockpit-style <br /> <span style={{ color: '#a78bfa' }}>Todo List.</span>
              </Title>
              <Text type="secondary" style={{ fontSize: 18, maxWidth: 600, display: 'block' }}>
                Manage your tasks with an uncompromising aesthetic. Built with React Context, Ant Design v5, and Asymmetrical Bento Grid architecture.
              </Text>
            </div>
          </Col>

          {/* Controls */}
          <Col span={24}>
            <PremiumCard className="reveal">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
                <Space wrap size="middle">
                  <Search
                    placeholder="Search tasks..."
                    onSearch={handleSearch}
                    style={{ width: 220 }}
                    size="large"
                    allowClear
                    onChange={e => { if (!e.target.value) handleSearch(''); }}
                  />
                  <Select
                    placeholder="Category"
                    style={{ width: 130 }}
                    size="large"
                    allowClear
                    onChange={val => setFilters({ category_id: val ?? '', page: 1 })}
                    options={categories.map(c => ({ label: c.name, value: c.id }))}
                  />
                  <Select
                    placeholder="Priority"
                    style={{ width: 120 }}
                    size="large"
                    allowClear
                    onChange={val => setFilters({ priority: val ?? '', page: 1 })}
                    options={[
                      { label: 'High', value: 'high' },
                      { label: 'Medium', value: 'medium' },
                      { label: 'Low', value: 'low' },
                    ]}
                  />
                  <Select
                    placeholder="Status"
                    style={{ width: 120 }}
                    size="large"
                    allowClear
                    onChange={val => setFilters({ completed: val ?? '', page: 1 })}
                    options={[
                      { label: 'Active', value: 'false' },
                      { label: 'Completed', value: 'true' },
                    ]}
                  />
                </Space>
                <Space wrap>
                  <Button
                    icon={<TagsOutlined />}
                    size="large"
                    onClick={() => setCategoryModalOpen(true)}
                    style={{ borderRadius: 10, borderColor: 'rgba(255,255,255,0.15)' }}
                  >
                    Categories
                  </Button>
                  <PremiumButton icon={<PlusOutlined />} onClick={() => setCreateDrawerOpen(true)}>
                    New Task
                  </PremiumButton>
                </Space>
              </div>
            </PremiumCard>
          </Col>

          {/* Asymmetrical Bento Grid */}
          <Col span={24}>
            <div className="bento-grid">
              {todos.map((todo, i) => (
                <PremiumCard
                  key={todo.id}
                  className="reveal"
                  style={{
                    gridColumn: i === 0 ? 'span 8' : (i === 1 ? 'span 4' : 'span 4'),
                    gridRow: i === 0 ? 'span 2' : 'span 1',
                    animationDelay: `${i * 60}ms`,
                    position: 'relative',
                    overflow: 'visible',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                        <EyebrowTag>{todo.category?.name || 'Uncategorized'}</EyebrowTag>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <PriorityDot priority={todo.priority} />
                          {/* Edit button */}
                          <button
                            title="Edit task"
                            onClick={() => setEditingTodo(todo)}
                            style={{
                              background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)',
                              borderRadius: 6, color: 'rgba(255,255,255,0.6)', cursor: 'pointer',
                              width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
                              transition: 'all 0.2s',
                              fontSize: 12,
                            }}
                            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(167,139,250,0.2)')}
                            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.07)')}
                          >
                            ✏️
                          </button>
                          {/* Delete button */}
                          <Popconfirm
                            title="Delete this task?"
                            description="This action cannot be undone."
                            onConfirm={() => handleDelete(todo.id)}
                            okText="Delete"
                            okButtonProps={{ danger: true }}
                          >
                            <button
                              title="Delete task"
                              style={{
                                background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)',
                                borderRadius: 6, color: 'rgba(239,68,68,0.7)', cursor: 'pointer',
                                width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                transition: 'all 0.2s',
                                fontSize: 12,
                              }}
                              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.15)')}
                              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.07)')}
                            >
                              🗑️
                            </button>
                          </Popconfirm>
                        </div>
                      </div>
                      <Title level={4} style={{ textDecoration: todo.completed ? 'line-through' : 'none', opacity: todo.completed ? 0.5 : 1 }}>
                        {todo.title}
                      </Title>
                      {todo.description && <Text type="secondary">{todo.description}</Text>}
                      {todo.due_date && (
                        <div style={{ marginTop: 8 }}>
                          <Tag color={dayjs(todo.due_date).isBefore(dayjs()) && !todo.completed ? 'error' : 'default'}>
                            Due: {dayjs(todo.due_date).format('MMM D, YYYY')}
                          </Tag>
                        </div>
                      )}
                    </div>

                    <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Checkbox checked={todo.completed} onChange={() => toggleComplete(todo.id)}>
                        <span style={{ color: todo.completed ? '#22c55e' : 'rgba(255,255,255,0.5)', fontWeight: 500 }}>
                          {todo.completed ? 'Completed' : 'Mark complete'}
                        </span>
                      </Checkbox>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {dayjs(todo.created_at).format('MMM D')}
                      </Text>
                    </div>
                  </div>
                </PremiumCard>
              ))}
              {todos.length === 0 && !loading && (
                <div style={{ gridColumn: 'span 12', textAlign: 'center', padding: '64px 0' }}>
                  <Text type="secondary" style={{ fontSize: 16 }}>No tasks found. Create one above!</Text>
                </div>
              )}
            </div>
          </Col>

          {/* Pagination */}
          {pagination.total > 0 && (
            <Col span={24} style={{ display: 'flex', justifyContent: 'center', marginTop: 32 }}>
              <Pagination
                current={pagination.current_page}
                total={pagination.total}
                pageSize={pagination.per_page}
                onChange={handlePageChange}
                showSizeChanger={false}
                showTotal={(total) => `${total} tasks`}
              />
            </Col>
          )}
        </Row>
      </div>

      {/* Create Todo Drawer */}
      <Drawer
        title="Create New Task"
        placement="right"
        onClose={() => setCreateDrawerOpen(false)}
        open={createDrawerOpen}
        size="large"
        styles={{ body: { padding: 32 } }}
      >
        <Form form={createForm} layout="vertical" onFinish={onCreateFinish}>
          <Form.Item name="title" label="Title" rules={[{ required: true }]}>
            <Input size="large" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={4} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="category_id" label="Category">
                <Select size="large" allowClear options={categories.map(c => ({ label: c.name, value: c.id }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="priority" label="Priority" initialValue="low">
                <Select size="large" options={[{ label: 'High', value: 'high' }, { label: 'Medium', value: 'medium' }, { label: 'Low', value: 'low' }]} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="due_date" label="Due Date">
            <DatePicker size="large" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item style={{ marginTop: 48 }}>
            <PremiumButton htmlType="submit" style={{ width: '100%', justifyContent: 'center' }}>
              Create Task
            </PremiumButton>
          </Form.Item>
        </Form>
      </Drawer>

      {/* Edit Todo Drawer */}
      <EditTodoDrawer
        todo={editingTodo}
        categories={categories}
        onClose={() => setEditingTodo(null)}
        onSave={handleUpdate}
      />

      {/* Category Management Modal */}
      <CategoryModal open={categoryModalOpen} onClose={() => setCategoryModalOpen(false)} />
    </>
  );
};

export default function App() {
  return (
    <TodoProvider>
      <TodoApp />
    </TodoProvider>
  );
}
