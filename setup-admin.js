import sqlite3 from "sqlite3";

const db = new sqlite3.Database("voting.db");

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password TEXT
    )
  `);

  db.run(`INSERT OR IGNORE INTO admins (username, password) VALUES (?, ?)`, [
    "admin",
    "admin123",
  ]);

  console.log("Admin table ready ✅");
});

db.close();
