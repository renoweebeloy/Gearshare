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
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS gears (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      daily_rate REAL NOT NULL,
      deposit REAL NOT NULL DEFAULT 0,
      condition TEXT NOT NULL,
      available_from TEXT NOT NULL,
      description TEXT DEFAULT '',
      image_url TEXT DEFAULT './assets/camera-sample.jpg',
      owner_id INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  return dbInstance;
}
