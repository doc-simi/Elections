import express from "express";
import sqlite3 from "sqlite3";
import session from "express-session";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const db = new sqlite3.Database("./voting.db");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(
  session({
    secret: "fyb-election-secret",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false },
  }),
);

// static assets only
app.use("/src", express.static(path.join(__dirname, "src")));

// public pages
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/index.html", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/success.html", (req, res) => {
  res.sendFile(path.join(__dirname, "success.html"));
});

app.get("/already-voted.html", (req, res) => {
  res.sendFile(path.join(__dirname, "already-voted.html"));
});

// protected vote page
app.get("/vote", (req, res) => {
  if (!req.session.user) {
    return res.redirect("/index.html");
  }

  res.sendFile(path.join(__dirname, "private", "vote.html"));
});

// login
app.post("/login", (req, res) => {
  const { matric_no, password } = req.body;

  db.get(
    "SELECT * FROM voters WHERE matric_no = ?",
    [matric_no],
    (err, user) => {
      if (err) {
        return res.status(500).send("Server error");
      }

      if (!user) {
        return res.status(401).send("Invalid matric number");
      }

      if (user.password !== password) {
        return res.status(401).send("Invalid password");
      }

      if (user.has_voted === 1) {
        return res.redirect("/already-voted.html");
      }

      req.session.user = {
        id: user.id,
        matric_no: user.matric_no,
      };

      return res.redirect("/vote");
    },
  );
});

// vote submission
app.post("/vote", (req, res) => {
  if (!req.session.user) {
    return res.redirect("/index.html");
  }

  const voterId = req.session.user.id;

  const selections = [
    req.body.president,
    req.body.vice_president,
    req.body.secretary,
    req.body.welfare,
    req.body.treasurer,
    req.body.financial_secretary,
    req.body.project_coordinator,
    req.body.events_coordinator,
    req.body.transport,
    req.body.pro,
  ];

  const hasMissing = selections.some((item) => !item);
  if (hasMissing) {
    return res
      .status(400)
      .send("Please select one candidate for every position.");
  }

  db.get("SELECT * FROM voters WHERE id = ?", [voterId], (err, voter) => {
    if (err) {
      return res.status(500).send("Server error");
    }

    if (!voter) {
      return res.status(404).send("Voter not found");
    }

    if (voter.has_voted === 1) {
      return res.redirect("/already-voted.html");
    }

    db.serialize(() => {
      db.run("BEGIN TRANSACTION");

      for (const candidateId of selections) {
        db.run(
          "UPDATE candidates SET vote_count = vote_count + 1 WHERE id = ?",
          [candidateId],
        );
      }

      db.run(
        "UPDATE voters SET has_voted = 1 WHERE id = ?",
        [voterId],
        (updateErr) => {
          if (updateErr) {
            db.run("ROLLBACK");
            return res.status(500).send("Could not submit vote");
          }

          db.run("COMMIT", (commitErr) => {
            if (commitErr) {
              db.run("ROLLBACK");
              return res.status(500).send("Could not complete vote");
            }

            req.session.destroy(() => {
              return res.redirect("/success.html");
            });
          });
        },
      );
    });
  });
});

app.get("/results.html", (req, res) => {
  res.sendFile(path.join(__dirname, "results.html"));
});

app.get("/results", (req, res) => {
  db.all(
    "SELECT id, name, position, vote_count FROM candidates ORDER BY position, vote_count DESC, name",
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).send("Server error");
      }

      const grouped = {};

      rows.forEach((candidate) => {
        if (!grouped[candidate.position]) {
          grouped[candidate.position] = [];
        }
        grouped[candidate.position].push(candidate);
      });

      res.json(grouped);
    },
  );
});

// logout
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/index.html");
  });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
