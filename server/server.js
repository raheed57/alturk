// server.js
// سيرفر Express + APIs للتسجيل/تذكرني/الأسئلة/الAdmin/الدائرة

require("dotenv").config();
const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { db, initDb, seedWheelNames } = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "CHANGE_ME";

// بيانات الأدمن كما طلبتي حرفيًا
const ADMIN_USERNAME = "admen";
const ADMIN_PASSWORD = "noOneCanSee57";

// إعدادات عامة
app.use(express.json());
app.use(cookieParser());

// تقديم ملفات الواجهة (Front-end)
app.use(express.static(path.join(__dirname, "..", "public")));

// تهيئة DB
initDb();

// مثال: ضعي أسماء عائلتك هنا (عدليها قبل التشغيل أول مرة)
seedWheelNames([
  "أبو ناصر",
  "أم ناصر",
  "ناصر",
  "سارة",
  "فهد",
  "لولوة",
  "عبدالله",
  "ريم"
]);

/** =========================
 *  أدوات مساعدة للتوثيق
 *  ========================= */

// إنشاء توكن JWT
function signToken(payload, rememberMe) {
  // إذا تذكرني = true: نخلي الكوكي طويل (مثلاً 30 يوم)
  // إذا false: كوكي جلسة (ينتهي بإغلاق المتصفح)
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: rememberMe ? "30d" : "8h" });
  return token;
}

// ميدل وير: قراءة المستخدم من الكوكي
function authRequired(req, res, next) {
  try {
    const token = req.cookies.auth_token;
    if (!token) return res.status(401).json({ error: "UNAUTHORIZED" });
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, username, role }
    return next();
  } catch (e) {
    return res.status(401).json({ error: "UNAUTHORIZED" });
  }
}

// ميدل وير: أدمن فقط
function adminRequired(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "FORBIDDEN" });
  }
  return next();
}

/** =========================
 *  Auth APIs
 *  ========================= */

// تسجيل دخول (وأيضًا إنشاء حساب تلقائي إذا المستخدم جديد)
app.post("/api/auth/login", (req, res) => {
  const { username, password, rememberMe } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: "MISSING_FIELDS" });
  }

  // حالة الأدمن
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    const token = signToken({ id: 0, username, role: "admin" }, !!rememberMe);

    // إعداد الكوكي
    res.cookie("auth_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false, // إذا رفعتيه HTTPS خليها true
      maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : undefined
    });

    return res.json({ ok: true, role: "admin", username });
  }

  // مستخدم عادي: نبحث عنه
  db.get(`SELECT id, username, password_hash FROM users WHERE username = ?`, [username], async (err, row) => {
    if (err) return res.status(500).json({ error: "DB_ERROR" });

    // إذا غير موجود: نسوي إنشاء حساب تلقائي
    if (!row) {
      try {
        const hash = await bcrypt.hash(password, 10);
        db.run(
          `INSERT INTO users (username, password_hash) VALUES (?, ?)`,
          [username, hash],
          function (err2) {
            if (err2) return res.status(500).json({ error: "DB_ERROR" });

            const userId = this.lastID;
            const token = signToken({ id: userId, username, role: "user" }, !!rememberMe);

            res.cookie("auth_token", token, {
              httpOnly: true,
              sameSite: "lax",
              secure: false,
              maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : undefined
            });

            return res.json({ ok: true, role: "user", username });
          }
        );
      } catch {
        return res.status(500).json({ error: "HASH_ERROR" });
      }
      return;
    }

    // إذا موجود: لازم كلمة المرور تطابق (شرط: لكل يوزر باس واحد فقط)
    const isOk = await bcrypt.compare(password, row.password_hash);
    if (!isOk) {
      return res.status(401).json({ error: "WRONG_PASSWORD" });
    }

    const token = signToken({ id: row.id, username: row.username, role: "user" }, !!rememberMe);
    res.cookie("auth_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : undefined
    });

    return res.json({ ok: true, role: "user", username: row.username });
  });
});

// تسجيل خروج
app.post("/api/auth/logout", (req, res) => {
  res.clearCookie("auth_token");
  return res.json({ ok: true });
});

// من أنا؟
app.get("/api/me", authRequired, (req, res) => {
  return res.json({ ok: true, user: req.user });
});

/** =========================
 *  Q&A APIs
 *  ========================= */

// المستخدم يرسل سؤال (يظهر بالأدمن)
app.post("/api/questions", authRequired, (req, res) => {
  const { question } = req.body || {};
  if (!question || !String(question).trim()) return res.status(400).json({ error: "EMPTY_QUESTION" });

  // الأدمن ما يحتاج يسأل هنا
  if (req.user.role === "admin") return res.status(400).json({ error: "ADMIN_CANNOT_ASK_HERE" });

  db.run(
    `INSERT INTO questions (user_id, question_text) VALUES (?, ?)`,
    [req.user.id, String(question).trim()],
    function (err) {
      if (err) return res.status(500).json({ error: "DB_ERROR" });
      return res.json({ ok: true, questionId: this.lastID });
    }
  );
});

// المستخدم يشوف أسئلته وردودنا
app.get("/api/questions/mine", authRequired, (req, res) => {
  if (req.user.role === "admin") return res.json({ ok: true, items: [] });

  db.all(
    `SELECT id, question_text, answer_text, created_at, answered_at
     FROM questions
     WHERE user_id = ?
     ORDER BY id DESC`,
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "DB_ERROR" });
      return res.json({ ok: true, items: rows || [] });
    }
  );
});

// الأدمن يشوف كل الأسئلة
app.get("/api/admin/questions", authRequired, adminRequired, (req, res) => {
  db.all(
    `SELECT q.id, q.question_text, q.answer_text, q.created_at, q.answered_at,
            u.username AS asked_by
     FROM questions q
     JOIN users u ON u.id = q.user_id
     ORDER BY q.id DESC`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "DB_ERROR" });
      return res.json({ ok: true, items: rows || [] });
    }
  );
});

// الأدمن يرد على سؤال
app.post("/api/admin/questions/:id/answer", authRequired, adminRequired, (req, res) => {
  const qid = Number(req.params.id);
  const { answer } = req.body || {};
  if (!qid) return res.status(400).json({ error: "BAD_ID" });
  if (!answer || !String(answer).trim()) return res.status(400).json({ error: "EMPTY_ANSWER" });

  db.run(
    `UPDATE questions
     SET answer_text = ?, answered_at = datetime('now')
     WHERE id = ?`,
    [String(answer).trim(), qid],
    function (err) {
      if (err) return res.status(500).json({ error: "DB_ERROR" });
      return res.json({ ok: true, updated: this.changes });
    }
  );
});

/** =========================
 *  Wheel APIs
 *  ========================= */

// جلب الأسماء المتاحة (غير المختارة)
app.get("/api/wheel/names", authRequired, (req, res) => {
  // الأدمن ما يحتاج
  if (req.user.role === "admin") return res.json({ ok: true, names: [] });

  db.all(
    `SELECT name_text FROM wheel_names WHERE chosen_by_user_id IS NULL ORDER BY id ASC`,
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "DB_ERROR" });
      return res.json({ ok: true, names: (rows || []).map(r => r.name_text) });
    }
  );
});

// معرفة اسم المستخدم إن كان سبق واختار
app.get("/api/wheel/mine", authRequired, (req, res) => {
  if (req.user.role === "admin") return res.json({ ok: true, myName: null });

  db.get(
    `SELECT name_text FROM wheel_names WHERE chosen_by_user_id = ? LIMIT 1`,
    [req.user.id],
    (err, row) => {
      if (err) return res.status(500).json({ error: "DB_ERROR" });
      return res.json({ ok: true, myName: row ? row.name_text : null });
    }
  );
});

// تدوير الدائرة: اختيار اسم واحد بشكل "Atomic" لمنع التكرار
app.post("/api/wheel/spin", authRequired, (req, res) => {
  if (req.user.role === "admin") return res.status(400).json({ error: "ADMIN_NO_SPIN" });

  // إذا المستخدم عنده اسم سابق، نرجعه
  db.get(
    `SELECT id, name_text FROM wheel_names WHERE chosen_by_user_id = ? LIMIT 1`,
    [req.user.id],
    (err, existing) => {
      if (err) return res.status(500).json({ error: "DB_ERROR" });
      if (existing) return res.json({ ok: true, name: existing.name_text, alreadyHad: true });

      // Transaction
      db.serialize(() => {
        db.run("BEGIN IMMEDIATE TRANSACTION");

        // نجيب قائمة المتاح ثم نختار عشوائي
        db.all(
          `SELECT id, name_text FROM wheel_names WHERE chosen_by_user_id IS NULL`,
          [],
          (err2, rows) => {
            if (err2) {
              db.run("ROLLBACK");
              return res.status(500).json({ error: "DB_ERROR" });
            }

            if (!rows || rows.length === 0) {
              db.run("ROLLBACK");
              return res.status(409).json({ error: "NO_NAMES_LEFT" });
            }

            const pick = rows[Math.floor(Math.random() * rows.length)];

            // نحاول نعمل UPDATE بشرط أنه لسه فاضي (حماية إضافية)
            db.run(
              `UPDATE wheel_names
               SET chosen_by_user_id = ?, chosen_at = datetime('now')
               WHERE id = ? AND chosen_by_user_id IS NULL`,
              [req.user.id, pick.id],
              function (err3) {
                if (err3) {
                  db.run("ROLLBACK");
                  return res.status(500).json({ error: "DB_ERROR" });
                }

                // لو ما تغير شيء معناها أحد سبقنا في نفس اللحظة
                if (this.changes === 0) {
                  db.run("ROLLBACK");
                  return res.status(409).json({ error: "RACE_TRY_AGAIN" });
                }

                db.run("COMMIT");
                return res.json({ ok: true, name: pick.name_text, alreadyHad: false });
              }
            );
          }
        );
      });
    }
  );
});

/** =========================
 *  تشغيل السيرفر
 *  ========================= */

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
