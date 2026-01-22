// db.js
// هذا الملف مسؤول عن إنشاء قاعدة البيانات (SQLite) والجداول المطلوبة تلقائيًا

const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const DB_PATH = path.join(__dirname, "eid_family.sqlite");
const db = new sqlite3.Database(DB_PATH);

// دالة تشغيل أوامر SQL بشكل تسلسلي
function initDb() {
  db.serialize(() => {
    // جدول المستخدمين
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);

    // جدول الأسئلة/الردود
    db.run(`
      CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        question_text TEXT NOT NULL,
        answer_text TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        answered_at TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // جدول أسماء الدائرة (الفعالية الأولى)
    db.run(`
      CREATE TABLE IF NOT EXISTS wheel_names (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name_text TEXT UNIQUE NOT NULL,
        chosen_by_user_id INTEGER,
        chosen_at TEXT,
        FOREIGN KEY (chosen_by_user_id) REFERENCES users(id)
      )
    `);
  });
}

/**
 * إضافة أسماء الدائرة مرة واحدة.
 * إذا كان الاسم موجود، يتجاهله.
 */
function seedWheelNames(names = []) {
  db.serialize(() => {
    const stmt = db.prepare(`INSERT OR IGNORE INTO wheel_names (name_text) VALUES (?)`);
    for (const n of names) stmt.run(n);
    stmt.finalize();
  });
}

module.exports = { db, initDb, seedWheelNames };
