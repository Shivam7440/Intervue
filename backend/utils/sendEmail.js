const nodemailer = require("nodemailer");

const buildOtpEmailHtml = ({ name, otp }) => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
    <h2 style="margin: 0 0 12px; color: #111827;">Verify your email address</h2>
    <p style="color: #4b5563; font-size: 14px; line-height: 1.5;">
      Hi ${name || "there"},<br/>
      Use the 6-digit verification code below to activate your <strong>INTERVUE AI Interviewer</strong> account:
    </p>
    <div style="margin: 24px 0; padding: 16px; background: #f3f4f6; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #111827;">
      ${otp}
    </div>
    <p style="color: #6b7280; font-size: 12px; margin: 0;">
      This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.
    </p>
  </div>
`;

const sendViaBrevo = async ({ apiKey, senderEmail, to, name, subject, htmlContent }) => {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: "INTERVUE AI Interviewer", email: senderEmail },
      to: [{ email: to, name: name || to }],
      subject,
      htmlContent,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Brevo email failed (${response.status}): ${errBody}`);
  }
};

/**
 * Send a 6-digit OTP verification email.
 * Uses Brevo HTTPS API when BREVO_API_KEY is set (recommended on Render/cloud),
 * otherwise falls back to Nodemailer Gmail SMTP (for local development).
 */
const sendOtpEmail = async ({ to, name, otp }) => {
  const subject = "Verify your email — INTERVUE AI Interviewer";
  const htmlContent = buildOtpEmailHtml({ name, otp });
  const brevoApiKey = (process.env.BREVO_API_KEY || "").trim();

  if (brevoApiKey) {
    const senderEmail = (
      process.env.BREVO_SENDER_EMAIL ||
      process.env.EMAIL_USER ||
      ""
    ).trim();

    if (!senderEmail) {
      throw new Error(
        "Sender email is missing. Set BREVO_SENDER_EMAIL or EMAIL_USER in environment variables."
      );
    }

    await sendViaBrevo({
      apiKey: brevoApiKey,
      senderEmail,
      to,
      name,
      subject,
      htmlContent,
    });
    return;
  }

  const user = (process.env.EMAIL_USER || "").trim();
  const pass = (process.env.EMAIL_PASS || "").trim();

  if (!user || !pass || pass.includes("your_")) {
    throw new Error(
      "Email service is not configured. Set BREVO_API_KEY (or EMAIL_USER and EMAIL_PASS) in environment variables."
    );
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  await transporter.sendMail({
    from: `"INTERVUE AI Interviewer" <${user}>`,
    to,
    subject,
    html: htmlContent,
  });
};

module.exports = { sendOtpEmail };
