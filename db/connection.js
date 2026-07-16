/* ============================================================
   StudentHub — db/connection.js
   Opens (and lazily initializes) the SQLite database.
   ============================================================ */

const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'studenthub.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const isNewDb = !fs.existsSync(DB_PATH);
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Always run schema (CREATE TABLE IF NOT EXISTS — safe to re-run)
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

module.exports = { db, isNewDb };
