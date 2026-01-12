import express from "express";
import { OAuth2Client } from "google-auth-library";
import { nanoid } from "nanoid";
import { db } from "../db.js";
import { signToken } from "../auth.js";

export const googleAuth = express.Router();

const client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

function upsertGoogleUser({ sub, email }) {
  // 1) Find user by googleSub
  let user = db
    .prepare("SELECT id, email, routeId FROM users WHERE googleSub = ?")
    .get(sub);

  if (user) return user;

  // 2) If same email exists (registered locally), “link” it
  const existingByEmail = db
    .prepare("SELECT id, email, routeId FROM users WHERE email = ?")
    .get(email);

  if (existingByEmail) {
    db.prepare("UPDATE users SET googleSub = ?, updatedAt=datetime('now') WHERE id = ?")
      .run(sub, existingByEmail.id);
    return existingByEmail;
  }

  // 3) Create new user
  const routeId = nanoid(12);
  const info = db
    .prepare("INSERT INTO users (email, googleSub, routeId) VALUES (?, ?, ?)")
    .run(email, sub, routeId);

  user = db.prepare("SELECT id, email, routeId FROM users WHERE id = ?").get(info.lastInsertRowid);
  return user;
}

// Start OAuth (popup hits this)
googleAuth.get("/start", (req, res) => {
  const url = client.generateAuthUrl({
    access_type: "online",
    scope: ["openid", "email", "profile"],
    prompt: "select_account"
  });
  res.redirect(url);
});

// Google redirects here with ?code=...
googleAuth.get("/callback", async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).send("Missing code");

  try {
    const { tokens } = await client.getToken(code);

    // Verify identity (ID token) and extract user info
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const sub = payload?.sub;
    const email = payload?.email;

    if (!sub || !email) return res.status(401).send("Google token missing sub/email");

    const user = upsertGoogleUser({ sub, email });
    const jwt = signToken(user);

    // Return JWT to SPA via window.opener postMessage (safe for popups)
    const origin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
    res.type("html").send(`
<!doctype html>
<html>
  <body>
    <script>
      (function() {
        const msg = { type: "oauth-success", token: ${JSON.stringify(jwt)}, user: ${JSON.stringify(user)} };
        if (window.opener) window.opener.postMessage(msg, ${JSON.stringify(origin)});
        window.close();
      })();
    </script>
  </body>
</html>`);
  } catch (e) {
    console.error(e);
    res.status(500).send("Google auth failed");
  }
});
