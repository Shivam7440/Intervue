const User = require("../models/User");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const dns = require("dns").promises;
const jwt = require("jsonwebtoken");
const { sendOtpEmail } = require("../utils/sendEmail");

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const BLOCKED_EMAIL_DOMAINS = new Set([
    "test.com",
    "example.com",
    "example.org",
    "example.net",
    "localhost",
    "invalid",
]);

const hasValidEmailDomain = async (email) => {
    const domain = email.split("@")[1]?.toLowerCase();
    if (!domain || BLOCKED_EMAIL_DOMAINS.has(domain)) {
        return false;
    }
    try {
        const mxRecords = await dns.resolveMx(domain);
        return Array.isArray(mxRecords) && mxRecords.some((r) => r?.exchange?.trim());
    } catch {
        return false;
    }
};

const hashOtp = (otp) =>
    crypto.createHash("sha256").update(String(otp).trim()).digest("hex");

const issueAndSendOtp = async (user) => {
    const otp = crypto.randomInt(100000, 1000000).toString();
    user.otpHash = hashOtp(otp);
    user.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    await user.save();
    await sendOtpEmail({ to: user.email, name: user.name, otp });
};

// Generate JWT Token
const generateToken = (userId) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is missing from environment variables");
    }
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// @desc    Register a new user (sends 6-digit email OTP)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    try {
        const { name, password, profileImageUrl } = req.body;
        const email = req.body.email?.trim().toLowerCase();

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email, and password are required" });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email) || !(await hasValidEmailDomain(email))) {
            return res.status(400).json({ message: "Please enter a valid email ID." });
        }

        // Hash Password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Check if user already exists
        let user = await User.findOne({ email });
        if (user && user.isVerified !== false) {
            return res.status(400).json({ message: "User already exists" });
        }

        if (user) {
            // Unverified account re-registering: update details and resend OTP
            user.name = name;
            user.password = hashedPassword;
            user.profileImageUrl = profileImageUrl || user.profileImageUrl;
        } else {
            user = new User({
                name,
                email,
                password: hashedPassword,
                profileImageUrl,
                isVerified: false,
            });
        }

        await issueAndSendOtp(user);

        res.status(201).json({
            requiresVerification: true,
            email: user.email,
            message: "Verification code sent to your email.",
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// @desc    Verify email with 6-digit OTP and return JWT
// @route   POST /api/auth/verify-email
// @access  Public
const verifyEmail = async (req, res) => {
    try {
        const email = req.body.email?.trim().toLowerCase();
        const otp = req.body.otp?.trim();

        if (!email || !otp) {
            return res.status(400).json({ message: "Email and verification code are required" });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.isVerified) {
            return res.status(400).json({ message: "Email is already verified" });
        }

        if (!user.otpHash || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
            return res.status(400).json({ message: "Verification code expired. Please request a new one." });
        }

        if (hashOtp(otp) !== user.otpHash) {
            return res.status(400).json({ message: "Invalid verification code" });
        }

        user.isVerified = true;
        user.otpHash = null;
        user.otpExpiresAt = null;
        await user.save();

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            profileImageUrl: user.profileImageUrl,
            token: generateToken(user._id),
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// @desc    Resend 6-digit email OTP
// @route   POST /api/auth/resend-otp
// @access  Public
const resendOtp = async (req, res) => {
    try {
        const email = req.body.email?.trim().toLowerCase();
        if (!email) {
            return res.status(400).json({ message: "Email is required" });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.isVerified !== false) {
            return res.status(400).json({ message: "Email is already verified" });
        }

        await issueAndSendOtp(user);

        res.json({ message: "A new verification code has been sent to your email." });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    try {
        const email = req.body.email?.trim().toLowerCase();
        const { password } = req.body;

        const user = await User.findOne({ email });
        if(!user){
            return res.status(401).json({ message: "Invalid email or password" });
        }

        // Compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch){
            return res.status(401).json({ message: "Invalid email or password" });
        }

        if (user.isVerified === false) {
            return res.status(403).json({
                message: "Please verify your email before logging in.",
                requiresVerification: true,
                email: user.email,
            });
        }

        // Return user data with JWT
        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            profileImageUrl: user.profileImageUrl,
            token: generateToken(user._id)
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }

};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private (Requires JWT)
const getUserProfile = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(404).json({ message: "User not found" });
        }
        const user = await User.findById(req.user._id).select("-password");
        if(!user){
            return res.status(404).json({ message: "User not found"});
        }
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = { registerUser, verifyEmail, resendOtp, loginUser, getUserProfile };