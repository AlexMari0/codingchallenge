import { Sequelize } from 'sequelize';
import configData from '../../config/config.json';

const env = process.env.NODE_ENV || 'development';
const config = (configData as any)[env];

export const sequelize = new Sequelize(
  config.database,
  config.username,
  config.password,
  config
);
