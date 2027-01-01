// Storage. With DATABASE_URL set it uses Postgres (what you want online).
// Without it, a local file, which is fine on your own computer but is wiped
// by free hosts whenever they restart the app.
const path = require("path");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, about TEXT NOT NULL DEFAULT '',
  avatar TEXT, key_hash TEXT NOT NULL UNIQUE, created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS friends (
  a TEXT NOT NULL, b TEXT NOT NULL, asked_by TEXT NOT NULL, accepted INTEGER NOT NULL DEFAULT 0, created BIGINT NOT NULL,
  PRIMARY KEY (a, b));
CREATE INDEX IF NOT EXISTS friends_b ON friends (b);
CREATE TABLE IF NOT EXISTS chats (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT, dm_key TEXT UNIQUE, created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS members (
  chat TEXT NOT NULL, person TEXT NOT NULL, last_read BIGINT NOT NULL DEFAULT 0, PRIMARY KEY (chat, person));
CREATE INDEX IF NOT EXISTS members_person ON members (person);
CREATE TABLE IF NOT EXISTS messages (
  id BIGINT PRIMARY KEY, chat TEXT NOT NULL, author TEXT NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL, file TEXT);
CREATE INDEX IF NOT EXISTS messages_chat ON messages (chat, id);
CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, type TEXT NOT NULL, data BYTEA NOT NULL, created BIGINT NOT NULL);
`;

async function open() {
  let q, kind;
  if (process.env.DATABASE_URL) {
    const pg = require("pg");
    pg.types.setTypeParser(20, Number); // our big numbers all fit
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    pool.on("error", (e) => console.error("database connection:", e.message));
    q = async (sql, args = []) => (await pool.query(sql, args)).rows;
    kind = "postgres";
  } else {
    const { DatabaseSync } = require("node:sqlite");
    const file = new DatabaseSync(path.join(process.env.DATA_DIR || __dirname, "backrow.db"));
    file.exec("PRAGMA journal_mode = WAL");
    q = async (sql, args = []) => file.prepare(sql.replace(/\$(\d+)/g, "?$1")).all(...args);
    kind = "file";
  }
  for (const s of SCHEMA.split(";").map((s) => s.trim()).filter(Boolean)) await q(s);
  return { q, one: async (sql, args) => (await q(sql, args))[0], kind };
}
module.exports = { open };
