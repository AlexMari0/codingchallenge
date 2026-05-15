import { Router } from 'express';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../controllers/categoryController';
import { getTodos, getTodoById, createTodo, updateTodo, deleteTodo, toggleTodoComplete } from '../controllers/todoController';

const router = Router();

// Categories
router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Todos
router.get('/todos', getTodos);
router.post('/todos', createTodo);
router.get('/todos/:id', getTodoById);
router.put('/todos/:id', updateTodo);
router.delete('/todos/:id', deleteTodo);
router.patch('/todos/:id/complete', toggleTodoComplete);

export default router;
