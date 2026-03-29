import sqlite3 from "sqlite3";

const db = new sqlite3.Database("voting.db");

db.serialize(() => {
  db.run("DROP TABLE IF EXISTS voters");
  db.run("DROP TABLE IF EXISTS candidates");

  console.log("Old tables deleted ✅");
});

db.close();
