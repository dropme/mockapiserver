import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db } from "./db.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const TOKEN_TTL = "7d";

export function signToken(user) {
  return jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export function registerHandler(req, res) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { email, password } = parsed.data;

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) return res.status(409).json({ error: "Email already in use" });

  const passwordHash = bcrypt.hashSync(password, 10);

  // routeId is what you expose publicly (keep it non-guessable)
  // nanoid is good; 10-16 chars is typical
  const routeId = nanoid(12);

  const info = db
    .prepare("INSERT INTO users (email, passwordHash, routeId) VALUES (?, ?, ?)")
    .run(email, passwordHash, routeId);

  const user = db.prepare("SELECT id, email, routeId FROM users WHERE id = ?").get(info.lastInsertRowid);
  const token = signToken(user);

  res.json({ token, user });
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

export function loginHandler(req, res) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { email, password } = parsed.data;

  const user = db.prepare("SELECT id, email, passwordHash, routeId FROM users WHERE email = ?").get(email);
  if (!user || !user.passwordHash) return res.status(401).json({ error: "Invalid credentials" });

  const ok = bcrypt.compareSync(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });

  const token = signToken(user);
  res.json({ token, user: { id: user.id, email: user.email, routeId: user.routeId } });
}
