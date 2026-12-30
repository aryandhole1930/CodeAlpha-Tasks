
const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
// USER REGISTRATION

const registerUser = async (req, res) => {
    try {
        const { username, email, password, full_name } = req.body;

        // Validate required fields and data types
        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Username, email and password are required."
            });
        }

        // Normalize input
        const cleanUsername = username.trim().toLowerCase();
        const cleanEmail = email.trim().toLowerCase();

        // Validate username
        if (!/^[a-z0-9_]{3,50}$/.test(cleanUsername)) {
            return res.status(400).json({
                message: "Username must be 3-50 characters and contain only letters, numbers and underscores."
            });
        }

        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (cleanEmail.length > 254 || !emailRegex.test(cleanEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        // Validate password
        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                message: "Password must contain between 8 and 72 characters."
            });
        }

        // Validate optional full name
        let cleanFullName = null;

        if (full_name !== undefined && full_name !== null) {
            if (typeof full_name !== "string" || full_name.trim().length > 100) {
                return res.status(400).json({
                    message: "Full name must be a valid string of at most 100 characters."
                });
            }

            cleanFullName = full_name.trim() || null;
        }

        // Check existing username or email
        const existingUser = await pool.query(
            "SELECT id FROM users WHERE username = $1 OR email = $2",
            [cleanUsername, cleanEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "Username or email already exists."
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user
        const result = await pool.query(
            `INSERT INTO users
            (username, email, password_hash, full_name)
            VALUES ($1, $2, $3, $4)
            RETURNING id, username, email, full_name, created_at`,
            [cleanUsername, cleanEmail, hashedPassword, cleanFullName]
        );

        return res.status(201).json({
            message: "User registered successfully!",
            user: result.rows[0]
        });

    } catch (error) {
        // Handle duplicate registration race conditions
        if (error.code === "23505") {
            return res.status(409).json({
                message: "Username or email already exists."
            });
        }

        console.error("Registration Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};



const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate required fields and data types
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        // Normalize email
        const cleanEmail = email.trim().toLowerCase();

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (cleanEmail.length > 254 || !emailRegex.test(cleanEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        // Find user by email
        const result = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [cleanEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = result.rows[0];

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // Generate JWT
        const token = jwt.sign(
            {
                id: user.id,
                username: user.username
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        return res.status(200).json({
            message: "Login successful!",
            token: token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                full_name: user.full_name,
                profile_image: user.profile_image
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            message: "Internal server error."
        });
    }
};


module.exports = {
    registerUser,
    loginUser
};