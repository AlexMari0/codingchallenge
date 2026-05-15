import app from './app';
import { sequelize } from './config/database';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connected...');
    
    // Sync models: create tables if they don't exist, but never alter/drop them
    // (alter:true causes SQLite FK constraint errors when data already exists)
    if (process.env.NODE_ENV !== 'production') {
      await sequelize.sync();
    }
    
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Unable to connect to the database:', error);
  }
};

startServer();
