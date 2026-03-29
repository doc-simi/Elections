import express from "express";
import sqlite3 from "sqlite3";
import session from "express-session";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const db = new sqlite3.Database("./voting.db");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function requireAdmin(req, res, next) {
  if (!req.session.admin) {
    return res.redirect("/admin-login");
  }

  next();
}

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

// HOME
app.get("/", (req, res) => {
  if (!req.session.user) {
    return res.sendFile(path.join(__dirname, "index.html"));
  }

  db.get(
    "SELECT has_voted FROM voters WHERE id = ?",
    [req.session.user.id],
    (err, voter) => {
      if (err || !voter) {
        req.session.destroy(() => {
          return res.sendFile(path.join(__dirname, "index.html"));
        });
        return;
      }

      if (voter.has_voted === 1) {
        return res.redirect("/already-voted");
      }

      return res.redirect("/vote");
    },
  );
});

app.get("/index", (req, res) => {
  if (!req.session.user) {
    return res.sendFile(path.join(__dirname, "index.html"));
  }

  db.get(
    "SELECT has_voted FROM voters WHERE id = ?",
    [req.session.user.id],
    (err, voter) => {
      if (err || !voter) {
        req.session.destroy(() => {
          return res.sendFile(path.join(__dirname, "index.html"));
        });
        return;
      }

      if (voter.has_voted === 1) {
        return res.redirect("/already-voted");
      }

      return res.redirect("/vote");
    },
  );
});

// SUCCESS
app.get("/success", (req, res) => {
  res.sendFile(path.join(__dirname, "success.html"));
});

// ALREADY VOTED
app.get("/already-voted", (req, res) => {
  res.sendFile(path.join(__dirname, "already-voted.html"));
});

// protected vote page
app.get("/vote", (req, res) => {
  if (!req.session.user) {
    return res.redirect("/index");
  }

  const TWELVE_MINUTES = 12 * 60 * 1000;

  if (!req.session.voteStartTime) {
    req.session.voteStartTime = Date.now();
  }

  const elapsed = Date.now() - req.session.voteStartTime;

  if (elapsed > TWELVE_MINUTES) {
    req.session.destroy(() => {
      return res
        .status(403)
        .send("Voting session expired. Please log in again.");
    });
    return;
  }

  db.get(
    "SELECT has_voted FROM voters WHERE id = ?",
    [req.session.user.id],
    (err, voter) => {
      if (err || !voter) {
        req.session.destroy(() => {
          return res.redirect("/index");
        });
        return;
      }

      if (voter.has_voted === 1) {
        return res.redirect("/already-voted");
      }

      return res.sendFile(path.join(__dirname, "private", "vote.html"));
    },
  );
});

// login
app.post("/login", (req, res) => {
  let { matric_no, password } = req.body;

  matric_no = matric_no?.toUpperCase();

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
        return res.redirect("/already-voted");
      }

      req.session.user = {
        id: user.id,
        matric_no: user.matric_no,
      };

      req.session.voteStartTime = Date.now();

      return res.redirect("/vote");
    },
  );
});

// vote submission
app.post("/vote", (req, res) => {
  if (!req.session.user) {
    return res.redirect("/index");
  }

  const TWELVE_MINUTES = 12 * 60 * 1000;

  if (!req.session.voteStartTime) {
    return res.status(403).send("Voting session expired. Please log in again.");
  }

  const elapsed = Date.now() - req.session.voteStartTime;

  if (elapsed > TWELVE_MINUTES) {
    req.session.destroy(() => {
      return res
        .status(403)
        .send("Time is up. Your voting session has expired.");
    });
    return;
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
      return res.redirect("/already-voted");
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

            delete req.session.voteStartTime;

            const matric = req.session.user.matric_no;
            const date = new Date().toLocaleString();

            return res.redirect(
              `/success?matric=${encodeURIComponent(matric)}&date=${encodeURIComponent(date)}`,
            );
          });
        },
      );
    });
  });
});

// VOTE TIME
app.get("/vote-time", (req, res) => {
  if (!req.session.user || !req.session.voteStartTime) {
    return res.status(401).json({ expired: true });
  }

  const TWELVE_MINUTES = 12 * 60 * 1000;
  const elapsed = Date.now() - req.session.voteStartTime;
  const remaining = Math.max(0, TWELVE_MINUTES - elapsed);

  res.json({
    remaining,
    expired: remaining <= 0,
  });
});

// USER
app.get("/me", (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ message: "Not logged in" });
  }

  res.json({
    matric_no: req.session.user.matric_no,
  });
});

app.get("/results", requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "results.html"));
});

app.get("/api/results", requireAdmin, (req, res) => {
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

// ADMIN LOGIN PAGE
app.get("/admin-login", (req, res) => {
  res.sendFile(path.join(__dirname, "admin-login.html"));
});

app.post("/admin-login", (req, res) => {
  const { username, password } = req.body;

  db.get(
    "SELECT * FROM admins WHERE username = ?",
    [username],
    (err, admin) => {
      if (err) {
        return res.status(500).send("Server error");
      }

      if (!admin) {
        return res.status(401).send("Invalid username");
      }

      if (admin.password !== password) {
        return res.status(401).send("Invalid password");
      }

      req.session.admin = {
        id: admin.id,
        username: admin.username,
      };

      return res.redirect("/results");
    },
  );
});

// logout
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/index");
  });
});

// Admin logout
app.get("/admin-logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/admin-login");
  });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
