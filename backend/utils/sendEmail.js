const nodemailer = require("nodemailer");

/**
 * Send a 6-digit OTP verification email using Nodemailer (Gmail SMTP).
 * Requires EMAIL_USER and EMAIL_PASS (Gmail App Password) in backend/.env.
 */
const sendOtpEmail = async ({ to, name, otp }) => {
  const user = (process.env.EMAIL_USER || "").trim();
  const pass = (process.env.EMAIL_PASS || "").trim();

  if (!user || !pass || pass.includes("your_")) {
    throw new Error(
      "Email service is not configured. Set EMAIL_USER and EMAIL_PASS (Gmail App Password) in backend/.env."
    );
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"INTERVUE AI Interviewer" <${user}>`,
    to,
    subject: "Verify your email — INTERVUE AI Interviewer",
    html: `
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
    `,
  });
};

module.exports = { sendOtpEmail };
