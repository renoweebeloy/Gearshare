import bcrypt from 'bcrypt';
import { getDb } from './db.js';

async function seed() {
  const db = await getDb();

  await db.exec('DELETE FROM gears; DELETE FROM users;');

  const aliceHash = await bcrypt.hash('password123', 10);
  const bobHash = await bcrypt.hash('password123', 10);

  const alice = await db.run(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    ['Alice Santos', 'alice@gearshare.local', aliceHash]
  );
  const bob = await db.run(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    ['Bob Reyes', 'bob@gearshare.local', bobHash]
  );

  const sampleGears = [
    ['Canon EOS M50 DSLR Camera Kit', 'Camera & Video', 450, 1000, 'Like New', '2026-12-16', 'Includes kit lens, 2 batteries, and 64GB SD card.', alice.lastID],
    ['Boya Wireless Lapel Mic Set', 'Audio & Lighting', 180, 300, 'Good', '2026-12-17', 'Dual wireless microphone for campus interviews.', alice.lastID],
    ['Casio fx-991EX Scientific Calculator', 'Academic & Lab', 50, 150, 'Good', '2026-12-15', 'Solar + battery scientific calculator.', bob.lastID],
    ['Heavy-Duty Aluminum Tripod', 'Camera & Video', 120, 250, 'Like New', '2026-12-18', 'Extends up to 170cm with phone mount included.', bob.lastID]
  ];

  for (const g of sampleGears) {
    await db.run(
      `INSERT INTO gears (title, category, daily_rate, deposit, condition, available_from, description, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      g
    );
  }

  console.log('Database seeded! Sample accounts:');
  console.log('1) alice@gearshare.local / password123');
  console.log('2) bob@gearshare.local   / password123');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
