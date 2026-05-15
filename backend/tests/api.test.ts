import request from 'supertest';
import app from '../src/app';
import { sequelize } from '../src/config/database';
import { Category } from '../src/models/Category';
import { Todo } from '../src/models/Todo';

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('API Routes', () => {
  let categoryId: number;
  let todoId: number;

  // ─── Categories CRUD ────────────────────────────────────────────────────────
  describe('Categories CRUD', () => {
    it('POST /api/categories - should create a new category', async () => {
      const res = await request(app)
        .post('/api/categories')
        .send({ name: 'Test Work', color: '#6366f1' });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('Test Work');
      expect(res.body.data.color).toBe('#6366f1');
      categoryId = res.body.data.id;
    });

    it('POST /api/categories - should return 400 if name is missing', async () => {
      const res = await request(app)
        .post('/api/categories')
        .send({ color: '#ff0000' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('GET /api/categories - should return all categories', async () => {
      const res = await request(app).get('/api/categories');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('PUT /api/categories/:id - should update a category', async () => {
      const res = await request(app)
        .put(`/api/categories/${categoryId}`)
        .send({ name: 'Updated Work', color: '#22c55e' });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Updated Work');
    });

    it('PUT /api/categories/:id - should return 404 for non-existent category', async () => {
      const res = await request(app)
        .put('/api/categories/99999')
        .send({ name: 'Nope' });

      expect(res.status).toBe(404);
    });
  });

  // ─── Todos CRUD ─────────────────────────────────────────────────────────────
  describe('Todos CRUD', () => {
    it('POST /api/todos - should create a new todo', async () => {
      const res = await request(app)
        .post('/api/todos')
        .send({
          title: 'Test Todo',
          description: 'A test description',
          category_id: categoryId,
          priority: 'high',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe('Test Todo');
      expect(res.body.data.priority).toBe('high');
      expect(res.body.data.category_id).toBe(categoryId);
      todoId = res.body.data.id;
    });

    it('POST /api/todos - should return 400 if title is missing', async () => {
      const res = await request(app)
        .post('/api/todos')
        .send({ description: 'No title here' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('GET /api/todos - should return todos with pagination', async () => {
      const res = await request(app).get('/api/todos?page=1&limit=10');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.current_page).toBe(1);
      expect(res.body.pagination.per_page).toBe(10);
      expect(res.body.pagination.total).toBeGreaterThan(0);
    });

    it('GET /api/todos - should filter by priority', async () => {
      const res = await request(app).get('/api/todos?priority=high');
      expect(res.status).toBe(200);
      res.body.data.forEach((todo: any) => {
        expect(todo.priority).toBe('high');
      });
    });

    it('GET /api/todos - should filter by category', async () => {
      const res = await request(app).get(`/api/todos?category_id=${categoryId}`);
      expect(res.status).toBe(200);
      res.body.data.forEach((todo: any) => {
        expect(todo.category_id).toBe(categoryId);
      });
    });

    it('GET /api/todos - should search by title', async () => {
      const res = await request(app).get('/api/todos?search=Test');
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      res.body.data.forEach((todo: any) => {
        expect(todo.title.toLowerCase()).toContain('test');
      });
    });

    it('GET /api/todos/:id - should get a specific todo', async () => {
      const res = await request(app).get(`/api/todos/${todoId}`);
      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(todoId);
    });

    it('GET /api/todos/:id - should return 404 for non-existent todo', async () => {
      const res = await request(app).get('/api/todos/99999');
      expect(res.status).toBe(404);
    });

    it('PUT /api/todos/:id - should update a todo', async () => {
      const res = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: 'Updated Todo Title', priority: 'medium' });

      expect(res.status).toBe(200);
      expect(res.body.data.title).toBe('Updated Todo Title');
      expect(res.body.data.priority).toBe('medium');
    });

    it('PATCH /api/todos/:id/complete - should toggle completion status to true', async () => {
      const res = await request(app).patch(`/api/todos/${todoId}/complete`);
      expect(res.status).toBe(200);
      expect(res.body.data.completed).toBe(true);
    });

    it('PATCH /api/todos/:id/complete - should toggle completion status back to false', async () => {
      const res = await request(app).patch(`/api/todos/${todoId}/complete`);
      expect(res.status).toBe(200);
      expect(res.body.data.completed).toBe(false);
    });

    it('GET /api/todos - should filter by completion status', async () => {
      // Mark as complete first
      await request(app).patch(`/api/todos/${todoId}/complete`);

      const res = await request(app).get('/api/todos?completed=true');
      expect(res.status).toBe(200);
      res.body.data.forEach((todo: any) => {
        expect(todo.completed).toBe(true);
      });
    });

    it('DELETE /api/todos/:id - should delete a todo', async () => {
      const res = await request(app).delete(`/api/todos/${todoId}`);
      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Todo deleted successfully');
    });

    it('DELETE /api/todos/:id - should return 404 after deletion', async () => {
      const res = await request(app).get(`/api/todos/${todoId}`);
      expect(res.status).toBe(404);
    });
  });

  // ─── Category Deletion ──────────────────────────────────────────────────────
  describe('Category deletion', () => {
    it('DELETE /api/categories/:id - should delete a category', async () => {
      const res = await request(app).delete(`/api/categories/${categoryId}`);
      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Category deleted successfully');
    });

    it('DELETE /api/categories/:id - should return 404 for non-existent category', async () => {
      const res = await request(app).delete('/api/categories/99999');
      expect(res.status).toBe(404);
    });
  });
});
