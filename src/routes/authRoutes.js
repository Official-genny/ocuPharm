import { createHash, randomBytes } from "node:crypto";
import { promisify } from "node:util";
import bcrypt from "bcryptjs";
import express from "express";
import { rateLimit } from "express-rate-limit";
import database from "../db/database.js";
import authEmailService from "../services/authEmailService.js";

const router = express.Router();
const allowedRoles = new Set([
  "student",
  "researcher",
  "healthcare-professional",
  "patient",
]);
const sessionCookieName = "ocupharm.sid";

function makeLimiter(limit, message) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_request, response) {
      response.status(429).json({ error: message });
    },
  });
}

const signupLimiter = makeLimiter(
  5,
  "Too many signup attempts. Please try again later.",
);
const loginLimiter = makeLimiter(
  10,
  "Too many sign-in attempts. Please try again later.",
);
const verificationLimiter = makeLimiter(
  5,
  "Too many verification requests. Please try again later.",
);

function getNormalizedEmail(value) {
  if (typeof value !== "string") {
    return null;
  }

  const email = value.trim().toLowerCase();
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return null;
  }

  return email;
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

async function createVerificationToken(client, userId) {
  const token = randomBytes(32).toString("base64url");
  await client.query(
    `DELETE FROM email_verification_tokens
     WHERE user_id = $1 AND consumed_at IS NULL`,
    [userId],
  );
  await client.query(
    `INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '24 hours')`,
    [userId, hashToken(token)],
  );

  return token;
}

async function sendVerificationLink(user, token) {
  await authEmailService.sendVerificationEmail({ email: user.email, token });
}

function logAuthFailure(message, error) {
  console.error(`${message}:`, error);
}

router.post("/signup", signupLimiter, async (request, response) => {
  const email = getNormalizedEmail(request.body?.email);
  const { password, role } = request.body ?? {};

  if (!email) {
    return response.status(400).json({ error: "Enter a valid email address." });
  }
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    return response.status(400).json({
      error: "Password must be between 12 and 128 characters.",
    });
  }
  if (typeof role !== "string" || !allowedRoles.has(role)) {
    return response.status(400).json({ error: "Choose a valid account role." });
  }

  let client;
  let user;
  let token;

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    client = await database.connect();
    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email, role`,
      [email, passwordHash, role],
    );
    user = result.rows[0];

    if (!user) {
      await client.query("ROLLBACK");
      return response.status(409).json({
        error: "An account with that email already exists. Sign in or request a new verification link.",
      });
    }

    token = await createVerificationToken(client, user.id);
    await client.query("COMMIT");
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch((rollbackError) => {
        logAuthFailure("Signup rollback failed", rollbackError);
      });
    }
    logAuthFailure("Account signup failed", error);
    return response.status(500).json({ error: "Could not create your account." });
  } finally {
    client?.release();
  }

  try {
    await sendVerificationLink(user, token);
  } catch (error) {
    logAuthFailure("Verification email delivery failed", error);
    return response.status(503).json({
      error: "Your account was created, but we could not send the verification email. Check your email settings or request another link.",
    });
  }

  return response.status(201).json({
    message: "Account created. Check your inbox for a verification link.",
  });
});

router.post("/verification/resend", verificationLimiter, async (request, response) => {
  const email = getNormalizedEmail(request.body?.email);
  if (!email) {
    return response.status(400).json({ error: "Enter a valid email address." });
  }

  let client;
  let user;
  let token;

  try {
    client = await database.connect();
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT id, email
       FROM users
       WHERE email = $1 AND email_verified_at IS NULL`,
      [email],
    );
    user = result.rows[0];

    if (user) {
      token = await createVerificationToken(client, user.id);
    }
    await client.query("COMMIT");
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch((rollbackError) => {
        logAuthFailure("Verification resend rollback failed", rollbackError);
      });
    }
    logAuthFailure("Verification resend failed", error);
    return response.status(500).json({
      error: "Could not process the verification request.",
    });
  } finally {
    client?.release();
  }

  if (user) {
    try {
      await sendVerificationLink(user, token);
    } catch (error) {
      logAuthFailure("Verification email delivery failed", error);
      return response.status(503).json({
        error: "Could not send a verification email. Please try again later.",
      });
    }
  }

  return response.status(202).json({
    message: "If an unverified account exists for that email, a new link has been sent.",
  });
});

router.post("/verification/confirm", verificationLimiter, async (request, response) => {
  const { token } = request.body ?? {};
  if (typeof token !== "string" || token.length < 32 || token.length > 128) {
    return response.status(400).json({
      error: "The verification link is invalid or has expired.",
    });
  }

  try {
    const result = await database.query(
      `WITH consumed AS (
         UPDATE email_verification_tokens
         SET consumed_at = NOW()
         WHERE token_hash = $1
           AND consumed_at IS NULL
           AND expires_at > NOW()
         RETURNING user_id
       )
       UPDATE users
       SET email_verified_at = COALESCE(email_verified_at, NOW()),
           updated_at = NOW()
       FROM consumed
       WHERE users.id = consumed.user_id
       RETURNING users.id`,
      [hashToken(token)],
    );

    if (result.rows.length === 0) {
      return response.status(400).json({
        error: "The verification link is invalid or has expired. Request a new one and try again.",
      });
    }

    return response.json({ message: "Email verified. You can now sign in." });
  } catch (error) {
    logAuthFailure("Email verification failed", error);
    return response.status(500).json({ error: "Could not verify your email." });
  }
});

router.post("/login", loginLimiter, async (request, response) => {
  const email = getNormalizedEmail(request.body?.email);
  const { password } = request.body ?? {};
  if (!email || typeof password !== "string" || password.length > 128) {
    return response.status(400).json({ error: "Enter a valid email and password." });
  }

  try {
    const result = await database.query(
      `SELECT id, email, role, password_hash, email_verified_at
       FROM users
       WHERE email = $1`,
      [email],
    );
    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return response.status(401).json({ error: "Email or password is incorrect." });
    }
    if (!user.email_verified_at) {
      return response.status(403).json({
        code: "email_not_verified",
        error: "Verify your email before signing in.",
      });
    }

    await promisify(request.session.regenerate).call(request.session);
    request.session.userId = user.id;
    await promisify(request.session.save).call(request.session);

    return response.json({
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch (error) {
    logAuthFailure("Sign-in failed", error);
    return response.status(500).json({ error: "Could not sign you in." });
  }
});

router.get("/session", async (request, response) => {
  if (!request.session.userId) {
    return response.status(401).json({ error: "Sign in to continue." });
  }

  try {
    const result = await database.query(
      `SELECT id, email, role
       FROM users
       WHERE id = $1 AND email_verified_at IS NOT NULL`,
      [request.session.userId],
    );
    const user = result.rows[0];

    if (!user) {
      await promisify(request.session.destroy).call(request.session);
      response.clearCookie(sessionCookieName, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
      return response.status(401).json({ error: "Sign in to continue." });
    }

    return response.json({ user });
  } catch (error) {
    logAuthFailure("Session lookup failed", error);
    return response.status(500).json({ error: "Could not check your session." });
  }
});

router.post("/logout", async (request, response) => {
  if (!request.session) {
    response.clearCookie(sessionCookieName);
    return response.status(204).end();
  }

  try {
    await promisify(request.session.destroy).call(request.session);
    response.clearCookie(sessionCookieName, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return response.status(204).end();
  } catch (error) {
    logAuthFailure("Sign-out failed", error);
    return response.status(500).json({ error: "Could not sign you out." });
  }
});

export default router;
