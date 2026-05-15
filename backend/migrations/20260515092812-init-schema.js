'use strict';

const fs = require('fs');
const path = require('path');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const sqlPath = path.join(__dirname, '001_create_schema.up.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await queryInterface.sequelize.query(sql);
  },

  async down(queryInterface, Sequelize) {
    const sqlPath = path.join(__dirname, '001_create_schema.down.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await queryInterface.sequelize.query(sql);
  }
};
