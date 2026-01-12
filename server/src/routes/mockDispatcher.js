import express from "express";
import { db, normalizePath } from "../db.js";

export const mockDispatcher = express.Router();

/**
 * Matches:
 *  /routes/:routeId/<any path>
 * Example:
 *  GET /routes/abc123/api/products
 */
mockDispatcher.all("/routes/:routeId/*", (req, res) => {
  const { routeId } = req.params;

  // req.params[0] is the wildcard part matched by "*"
  const wildcard = req.params[0] || "";
  const path = normalizePath("/" + wildcard);

  const method = req.method.toUpperCase();

  const user = db.prepare("SELECT id FROM users WHERE routeId = ?").get(routeId);
  if (!user) return res.status(404).send("RouteId not found");

  const mock = db.prepare(`
    SELECT * FROM mock_routes
    WHERE userId = ? AND method = ? AND path = ? AND enabled = 1
  `).get(user.id, method, path);

  if (!mock) return res.status(404).send("Mock route not found");

  // Set content type
  if (mock.contentType === "json") res.type("application/json");
  else if (mock.contentType === "xml") res.type("application/xml");
  else res.type("text/plain");

  res.status(mock.statusCode || 200).send(mock.responseBody);
});
