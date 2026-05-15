import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../config/database';
import { Category } from './Category';

export class Todo extends Model {
  public declare id: number;
  public declare title: string;
  public declare description: string | null;
  public declare completed: boolean;
  public declare category_id: number | null;
  public declare priority: 'low' | 'medium' | 'high';
  public declare due_date: Date | null;
  public declare readonly created_at: Date;
  public declare readonly updated_at: Date;
  
  public declare category?: Category;
}

Todo.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    completed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'categories',
        key: 'id',
      },
    },
    priority: {
      type: DataTypes.STRING,
      defaultValue: 'low',
    },
    due_date: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'todos',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

Todo.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });
Category.hasMany(Todo, { foreignKey: 'category_id', as: 'todos' });
