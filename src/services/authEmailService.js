import { Resend } from "resend";

async function sendVerificationEmail({ email, token }) {
  const { RESEND_API_KEY, AUTH_FROM_EMAIL, APP_BASE_URL } = process.env;

  if (!RESEND_API_KEY || !AUTH_FROM_EMAIL || !APP_BASE_URL) {
    throw new Error(
      "Email verification is not configured. Set RESEND_API_KEY, AUTH_FROM_EMAIL, and APP_BASE_URL.",
    );
  }

  const appUrl = new URL(APP_BASE_URL);
  if (
    !["http:", "https:"].includes(appUrl.protocol) ||
    (process.env.NODE_ENV === "production" && appUrl.protocol !== "https:")
  ) {
    throw new Error("APP_BASE_URL must use HTTPS in production.");
  }

  appUrl.hash = `/verify-email?token=${encodeURIComponent(token)}`;

  const resend = new Resend(RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: AUTH_FROM_EMAIL,
    to: email,
    subject: "Verify your OcuPharm email",
    text: `Verify your email address to activate your OcuPharm account: ${appUrl.href}`,
    html: `<p>Welcome to OcuPharm.</p><p><a href="${appUrl.href}">Verify your email address</a></p><p>This one-time link expires in 24 hours. If you did not create an account, you can ignore this message.</p>`,
  });

  if (error) {
    throw new Error(`Could not send verification email: ${error.message}`);
  }
}

export default { sendVerificationEmail };
