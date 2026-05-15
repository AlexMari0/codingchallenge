import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Todo, Category, Pagination } from '../types';

interface TodoContextType {
  todos: Todo[];
  categories: Category[];
  pagination: Pagination;
  loading: boolean;
  filters: {
    page: number;
    search: string;
    category_id: string;
    priority: string;
    completed: string;
  };
  setFilters: (filters: Partial<TodoContextType['filters']>) => void;
  fetchTodos: () => Promise<void>;
  fetchCategories: () => Promise<void>;
  createTodo: (todo: Partial<Todo>) => Promise<void>;
  updateTodo: (id: number, todo: Partial<Todo>) => Promise<void>;
  deleteTodo: (id: number) => Promise<void>;
  toggleComplete: (id: number) => Promise<void>;
  createCategory: (category: Partial<Category>) => Promise<void>;
  updateCategory: (id: number, category: Partial<Category>) => Promise<void>;
  deleteCategory: (id: number) => Promise<void>;
}

const defaultPagination: Pagination = { current_page: 1, per_page: 10, total: 0, total_pages: 1 };

const TodoContext = createContext<TodoContextType | undefined>(undefined);

export const TodoProvider = ({ children }: { children: ReactNode }) => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>(defaultPagination);
  const [loading, setLoading] = useState(false);
  const [filters, setFiltersState] = useState({
    page: 1,
    search: '',
    category_id: '',
    priority: '',
    completed: '',
  });

  const setFilters = (newFilters: Partial<typeof filters>) => {
    setFiltersState((prev) => ({ ...prev, ...newFilters }));
  };

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:3000/api/categories');
      const data = await res.json();
      if (data.data) setCategories(data.data);
    } catch (error) {
      console.error('Failed to fetch categories', error);
    }
  }, []);

  const fetchTodos = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== '') queryParams.append(key, String(value));
      });
      queryParams.append('limit', '10');

      const res = await fetch(`http://localhost:3000/api/todos?${queryParams.toString()}`);
      const data = await res.json();
      if (data.data) {
        setTodos(data.data);
        setPagination(data.pagination || defaultPagination);
      }
    } catch (error) {
      console.error('Failed to fetch todos', error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const createTodo = async (todo: Partial<Todo>) => {
    try {
      const res = await fetch('http://localhost:3000/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(todo),
      });
      if (res.ok) fetchTodos();
    } catch (error) {
      console.error('Failed to create todo', error);
    }
  };

  const updateTodo = async (id: number, todo: Partial<Todo>) => {
    try {
      const res = await fetch(`http://localhost:3000/api/todos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(todo),
      });
      if (res.ok) fetchTodos();
    } catch (error) {
      console.error('Failed to update todo', error);
    }
  };

  const deleteTodo = async (id: number) => {
    try {
      const res = await fetch(`http://localhost:3000/api/todos/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) fetchTodos();
    } catch (error) {
      console.error('Failed to delete todo', error);
    }
  };

  const toggleComplete = async (id: number) => {
    try {
      const res = await fetch(`http://localhost:3000/api/todos/${id}/complete`, {
        method: 'PATCH',
      });
      if (res.ok) fetchTodos();
    } catch (error) {
      console.error('Failed to toggle completion', error);
    }
  };

  const createCategory = async (category: Partial<Category>) => {
    try {
      const res = await fetch('http://localhost:3000/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(category),
      });
      if (res.ok) fetchCategories();
    } catch (error) {
      console.error('Failed to create category', error);
    }
  };

  const updateCategory = async (id: number, category: Partial<Category>) => {
    try {
      const res = await fetch(`http://localhost:3000/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(category),
      });
      if (res.ok) fetchCategories();
    } catch (error) {
      console.error('Failed to update category', error);
    }
  };

  const deleteCategory = async (id: number) => {
    try {
      const res = await fetch(`http://localhost:3000/api/categories/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchCategories();
        fetchTodos(); // refresh todos as category may have been nulled
      }
    } catch (error) {
      console.error('Failed to delete category', error);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  return (
    <TodoContext.Provider
      value={{
        todos,
        categories,
        pagination,
        loading,
        filters,
        setFilters,
        fetchTodos,
        fetchCategories,
        createTodo,
        updateTodo,
        deleteTodo,
        toggleComplete,
        createCategory,
        updateCategory,
        deleteCategory,
      }}
    >
      {children}
    </TodoContext.Provider>
  );
};

export const useTodo = () => {
  const context = useContext(TodoContext);
  if (context === undefined) {
    throw new Error('useTodo must be used within a TodoProvider');
  }
  return context;
};
