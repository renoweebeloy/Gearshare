import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import 'dotenv/config';

let dbInstance = null;

export async function getDb() {
  if (dbInstance) return dbInstance;

  dbInstance = await open({
    filename: process.env.DATABASE_URL || './gearshare.db',
    driver: sqlite3.Database
  });

  await dbInstance.exec('PRAGMA foreign_keys = ON;');

  await dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'renter',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS gears (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      daily_rate REAL NOT NULL,
      deposit REAL NOT NULL DEFAULT 0,
      condition TEXT NOT NULL DEFAULT 'Good',
      available_from TEXT NOT NULL,
      description TEXT DEFAULT '',
      image_url TEXT DEFAULT './assets/camera-sample.jpeg',
      owner_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Available',
      renter_id INTEGER DEFAULT NULL,
      renter_name TEXT DEFAULT NULL,
      rental_days INTEGER DEFAULT NULL,
      return_date TEXT DEFAULT NULL,
      rental_total REAL DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (renter_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  // Safe migration para sa daan nga users table
  const userCols = await dbInstance.all(`PRAGMA table_info(users);`);
  if (!userCols.some((c) => c.name === 'role')) {
    await dbInstance.exec(`ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'renter';`);
  }

  // Safe migration para sa daan nga gears table
  const gearCols = await dbInstance.all(`PRAGMA table_info(gears);`);
  const gearColNames = new Set(gearCols.map((c) => c.name));
  if (!gearColNames.has('status')) {
    await dbInstance.exec(`ALTER TABLE gears ADD COLUMN status TEXT NOT NULL DEFAULT 'Available';`);
  }
  if (!gearColNames.has('renter_id')) {
    await dbInstance.exec(`ALTER TABLE gears ADD COLUMN renter_id INTEGER DEFAULT NULL;`);
  }
  if (!gearColNames.has('renter_name')) {
    await dbInstance.exec(`ALTER TABLE gears ADD COLUMN renter_name TEXT DEFAULT NULL;`);
  }
  if (!gearColNames.has('rental_days')) {
    await dbInstance.exec(`ALTER TABLE gears ADD COLUMN rental_days INTEGER DEFAULT NULL;`);
  }
  if (!gearColNames.has('return_date')) {
    await dbInstance.exec(`ALTER TABLE gears ADD COLUMN return_date TEXT DEFAULT NULL;`);
  }
  if (!gearColNames.has('rental_total')) {
    await dbInstance.exec(`ALTER TABLE gears ADD COLUMN rental_total REAL DEFAULT NULL;`);
  }

  return dbInstance;
}