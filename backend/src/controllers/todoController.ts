import { Request, Response } from 'express';
import { Todo } from '../models/Todo';
import { Category } from '../models/Category';
import { Op } from 'sequelize';

export const getTodos = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const category_id = req.query.category_id as string;
    const priority = req.query.priority as string;
    const completed = req.query.completed as string;
    
    const offset = (page - 1) * limit;
    
    const where: any = {};
    if (search) {
      where.title = { [Op.like]: `%${search}%` };
    }
    if (category_id) {
      where.category_id = category_id;
    }
    if (priority) {
      where.priority = priority;
    }
    if (completed !== undefined && completed !== '') {
      where.completed = completed === 'true';
    }

    const { count, rows } = await Todo.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [{ model: Category, as: 'category' }]
    });

    res.json({
      data: rows,
      pagination: {
        current_page: page,
        per_page: limit,
        total: count,
        total_pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch todos' });
  }
};

export const getTodoById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const todo = await Todo.findByPk(id as string, { include: [{ model: Category, as: 'category' }] });
    if (!todo) return res.status(404).json({ error: 'Todo not found' });
    res.json({ data: todo });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch todo' });
  }
};

export const createTodo = async (req: Request, res: Response) => {
  try {
    const { title, description, category_id, priority, due_date } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });
    
    const todo = await Todo.create({ title, description, category_id, priority, due_date });
    const todoWithCategory = await Todo.findByPk(todo.id, { include: [{ model: Category, as: 'category' }] });
    
    res.status(201).json({ data: todoWithCategory });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create todo' });
  }
};

export const updateTodo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, category_id, priority, due_date, completed } = req.body;
    
    const todo = await Todo.findByPk(id as string);
    if (!todo) return res.status(404).json({ error: 'Todo not found' });
    
    await todo.update({ title, description, category_id, priority, due_date, completed });
    const updatedTodo = await Todo.findByPk(id as string, { include: [{ model: Category, as: 'category' }] });
    
    res.json({ data: updatedTodo });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update todo' });
  }
};

export const deleteTodo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const todo = await Todo.findByPk(id as string);
    if (!todo) return res.status(404).json({ error: 'Todo not found' });
    
    await todo.destroy();
    res.json({ message: 'Todo deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete todo' });
  }
};

export const toggleTodoComplete = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const todo = await Todo.findByPk(id as string);
    if (!todo) return res.status(404).json({ error: 'Todo not found' });
    
    await todo.update({ completed: !todo.completed });
    const updatedTodo = await Todo.findByPk(id as string, { include: [{ model: Category, as: 'category' }] });
    
    res.json({ data: updatedTodo });
  } catch (error) {
    res.status(500).json({ error: 'Failed to toggle todo completion' });
  }
};
