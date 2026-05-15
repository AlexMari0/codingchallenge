import { Model, DataTypes } from 'sequelize';
import { sequelize } from '../config/database';

export class Category extends Model {
  public declare id: number;
  public declare name: string;
  public declare color: string;
  public declare readonly created_at: Date;
  public declare readonly updated_at: Date;
}

Category.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    color: {
      type: DataTypes.STRING,
      defaultValue: '#000000',
    },
  },
  {
    sequelize,
    tableName: 'categories',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);
