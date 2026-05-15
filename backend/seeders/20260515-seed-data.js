'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Seed categories
    await queryInterface.bulkInsert('categories', [
      { name: 'Work', color: '#6366f1', created_at: new Date(), updated_at: new Date() },
      { name: 'Personal', color: '#22c55e', created_at: new Date(), updated_at: new Date() },
      { name: 'Shopping', color: '#f59e0b', created_at: new Date(), updated_at: new Date() },
      { name: 'Health', color: '#ef4444', created_at: new Date(), updated_at: new Date() },
    ], {});

    // Seed todos
    await queryInterface.bulkInsert('todos', [
      {
        title: 'Complete coding challenge',
        description: 'Build a full-stack todo application for Industrix',
        completed: false,
        category_id: 1,
        priority: 'high',
        due_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        title: 'Review pull requests',
        description: 'Check pending PRs on the main repository',
        completed: true,
        category_id: 1,
        priority: 'medium',
        due_date: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        title: 'Buy groceries',
        description: 'Milk, eggs, bread, and coffee',
        completed: false,
        category_id: 3,
        priority: 'low',
        due_date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        title: 'Morning workout',
        description: '30 minutes of cardio + strength training',
        completed: false,
        category_id: 4,
        priority: 'medium',
        due_date: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        title: 'Write API documentation',
        description: 'Document all REST endpoints with request/response examples',
        completed: false,
        category_id: 1,
        priority: 'high',
        due_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        title: 'Call dentist',
        description: 'Schedule annual checkup appointment',
        completed: false,
        category_id: 4,
        priority: 'low',
        due_date: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        title: 'Read React documentation',
        description: 'Go through the new React 19 release notes and hooks changes',
        completed: true,
        category_id: 2,
        priority: 'low',
        due_date: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('todos', null, {});
    await queryInterface.bulkDelete('categories', null, {});
  }
};
