import Database from "better-sqlite3";

export const db = new Database("data.sqlite");

// Users
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  passwordHash TEXT,
  googleSub TEXT UNIQUE,
  routeId TEXT NOT NULL UNIQUE,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mock_routes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL,
  method TEXT NOT NULL,
  path TEXT NOT NULL,
  contentType TEXT NOT NULL,
  statusCode INTEGER NOT NULL DEFAULT 200,
  responseBody TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(userId, method, path),
  FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
);
`);

export function normalizePath(p) {
  // Ensure it starts with "/" and has no trailing "/" (except root)
  if (!p) return "/";
  let s = p.trim();
  if (!s.startsWith("/")) s = "/" + s;
  if (s.length > 1 && s.endsWith("/")) s = s.slice(0, -1);
  return s;
}
