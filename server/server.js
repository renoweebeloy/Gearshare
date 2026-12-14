import 'dotenv/config';
import app from './app.js';
import { getDb } from './db.js';

const PORT = process.env.PORT || 3001;

getDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`GearShare server running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
