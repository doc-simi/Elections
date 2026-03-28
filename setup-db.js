import sqlite3 from "sqlite3";

const db = new sqlite3.Database("voting.db");

db.serialize(() => {
  // ================= TABLES =================

  db.run(`
    CREATE TABLE IF NOT EXISTS voters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      matric_no TEXT,
      password TEXT,
      has_voted INTEGER DEFAULT 0
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS candidates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      position TEXT,
      vote_count INTEGER DEFAULT 0
    )
  `);

  // ================= INSERT CANDIDATES =================

  const stmt = db.prepare(`
    INSERT INTO candidates (name, position) VALUES (?, ?)
  `);

  // PRESIDENT
  stmt.run("Adeniji Mololuwa", "President");
  stmt.run("Asaolu Mosimiloluwa", "President");
  stmt.run("Eseyin Daniel", "President");

  // VICE PRESIDENT
  stmt.run("Adebesin Ayoboyede", "Vice President");
  stmt.run("Ademola Oluwabori", "Vice President");
  stmt.run("Omotunwase Rejoice", "Vice President");

  // SECRETARY
  stmt.run("Ekundayo Peculiar", "Secretary");
  stmt.run("Ogunsesan Daniel Oluwadunmomi", "Secretary");
  stmt.run("Adetayo Toluwanimi", "Secretary");

  // WELFARE
  stmt.run("Abioye Ewaoluwa", "Welfare Officer");
  stmt.run("Abayomi Adedoyin", "Welfare Officer");
  stmt.run("Ilesanmi Ruth", "Welfare Officer");

  // TREASURER
  stmt.run("Arowoogun Opemipo", "Treasurer");
  stmt.run("Samuel James", "Treasurer");
  stmt.run("Emmanuel Okechukwu", "Treasurer");

  // FINANCIAL SECRETARY
  stmt.run("Owoeye Ayomide", "Financial Secretary");
  stmt.run("Divine Okechukwu", "Financial Secretary");
  stmt.run("Majekodunmi Favour", "Financial Secretary");

  // PROJECT COORDINATOR
  stmt.run("Akinya Jemima", "Project Coordinator");
  stmt.run("Oladele Sharon", "Project Coordinator");
  stmt.run("Peter Godbless Uwem", "Project Coordinator");

  // EVENTS
  stmt.run("Adeniran Samuel", "Events Coordinator");
  stmt.run("Oso Daniel", "Events Coordinator");
  stmt.run("Owolabi Esther Motunrayo", "Events Coordinator");

  // TRANSPORT
  stmt.run("Ahamefule Excellence", "Transport");
  stmt.run("Omotunwase Rejoice", "Transport");
  stmt.run("Gbagba Opeyemi", "Transport");

  // PRO
  stmt.run("Adeleke David", "PRO");
  stmt.run("Oluseye Olubukola", "PRO");
  stmt.run("Akinyemi Princess", "PRO");

  stmt.finalize();

  console.log("Candidates inserted ✅");

  // ================= INSERT VOTERS =================

  const stmtVoter = db.prepare(`
    INSERT INTO voters (matric_no, password)
    VALUES (?, ?)
  `);

  for (let i = 12000; i <= 13000; i++) {
    const matric = `RUN/CMP/22/${i}`;
    const password = "08000000000";

    stmtVoter.run(matric, password);
  }

  stmtVoter.finalize();

  console.log("Voters created ✅");
});

// CLOSE AFTER EVERYTHING
db.close();
