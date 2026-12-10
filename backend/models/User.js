const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        password: {type: String, required: true },
        profileImageUrl: { type: String, default: null },
        isVerified: { type: Boolean, default: false },
        otpHash: { type: String, default: null },
        otpExpiresAt: { type: Date, default: null },
    },
    { timestamps: true }
);

module.exports = mongoose.model("User", UserSchema);