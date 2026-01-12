import express from "express";
import { z } from "zod";
import { db, normalizePath } from "../db.js";
import { authRequired } from "../middleware/authRequired.js";

export const mockRoutesAdmin = express.Router();
mockRoutesAdmin.use(authRequired);

const createSchema = z.object({
  method: z.enum(["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"]),
  path: z.string().min(1),
  contentType: z.enum(["text", "json", "xml"]),
  statusCode: z.number().int().min(100).max(599).default(200),
  responseBody: z.string().default(""),
  enabled: z.boolean().default(true)
});

mockRoutesAdmin.get("/", (req, res) => {
  const rows = db.prepare("SELECT * FROM mock_routes WHERE userId = ? ORDER BY id DESC").all(req.user.id);
  res.json(rows);
});

mockRoutesAdmin.post("/", (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const data = parsed.data;
  const path = normalizePath(data.path);

  try {
    const info = db.prepare(`
      INSERT INTO mock_routes (userId, method, path, contentType, statusCode, responseBody, enabled)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      data.method,
      path,
      data.contentType,
      data.statusCode,
      data.responseBody,
      data.enabled ? 1 : 0
    );

    const row = db.prepare("SELECT * FROM mock_routes WHERE id = ?").get(info.lastInsertRowid);
    res.status(201).json(row);
  } catch (e) {
    if (String(e).includes("UNIQUE")) {
      return res.status(409).json({ error: "Route already exists for that method+path" });
    }
    throw e;
  }
});

mockRoutesAdmin.put("/:id", (req, res) => {
  const id = Number(req.params.id);
  const parsed = createSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const current = db.prepare("SELECT * FROM mock_routes WHERE id = ? AND userId = ?").get(id, req.user.id);
  if (!current) return res.status(404).json({ error: "Not found" });

  const next = { ...current, ...parsed.data };
  next.path = normalizePath(next.path);
  next.enabled = next.enabled ? 1 : 0;

  db.prepare(`
    UPDATE mock_routes
    SET method=?, path=?, contentType=?, statusCode=?, responseBody=?, enabled=?, updatedAt=datetime('now')
    WHERE id=? AND userId=?
  `).run(next.method, next.path, next.contentType, next.statusCode, next.responseBody, next.enabled, id, req.user.id);

  res.json(db.prepare("SELECT * FROM mock_routes WHERE id = ?").get(id));
});

mockRoutesAdmin.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare("DELETE FROM mock_routes WHERE id = ? AND userId = ?").run(id, req.user.id);
  if (info.changes === 0) return res.status(404).json({ error: "Not found" });
  res.status(204).send();
});
