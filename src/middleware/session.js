import "dotenv/config";
import { randomBytes } from "node:crypto";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";

const PgSessionStore = connectPgSimple(session);
const isTest = process.env.NODE_ENV === "test";
let sessionSecret = process.env.SESSION_SECRET;

if (isTest && !sessionSecret) {
  sessionSecret = "test-only-session-secret-never-use-in-production";
} else if (!sessionSecret && process.env.NODE_ENV === "production") {
  throw new Error("SESSION_SECRET must be configured in production.");
} else if (!sessionSecret) {
  sessionSecret = randomBytes(32).toString("hex");
  console.warn(
    "SESSION_SECRET is unset; using a temporary development secret. Set it in .env to keep sessions across restarts.",
  );
}

if (process.env.NODE_ENV === "production" && sessionSecret.length < 32) {
  throw new Error("SESSION_SECRET must be at least 32 characters.");
}

if (!isTest && !process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required for persistent authentication sessions.");
}

const store = isTest
  ? new session.MemoryStore()
  : new PgSessionStore({
      conString: process.env.DATABASE_URL,
      tableName: "auth_sessions",
      createTableIfMissing: false,
    });

export default session({
  name: "ocupharm.sid",
  secret: sessionSecret,
  store,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
});
