import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { registerHandler, loginHandler } from "./auth.js";
import { mockRoutesAdmin } from "./routes/mockRoutesAdmin.js";
import { mockDispatcher } from "./routes/mockDispatcher.js";
import { googleAuth } from "./routes/googleAuth.js";
import "./db.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));

// Optional: rate-limit the public dispatcher to avoid abuse
app.use("/routes", rateLimit({ windowMs: 60_000, max: 120 }));

app.post("/auth/register", registerHandler);
app.post("/auth/login", loginHandler);

// Authenticated CRUD for mocks
app.use("/mock-routes", mockRoutesAdmin);

// Public mock dispatcher
app.use(mockDispatcher);
app.use("/auth/google", googleAuth);
app.get("/", (req, res) => res.send("Mock API Server is running"));

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Listening on http://localhost:${port}`));
