import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-key-aasamedchem-12345';

/**
 * Handles new user registration.
 */
export async function register(req, res) {
  const { email, password, name, role } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  try {
    // 1. Check if email already in use
    const userCheck = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Email is already registered.' });
    }

    // 2. Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    const assignedRole = role === 'ADMIN' ? 'ADMIN' : 'SELLER';

    // 3. Insert user using raw SQL
    const insertResult = await query(
      'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
      [email, passwordHash, name, assignedRole]
    );

    const user = insertResult.rows[0];

    return res.status(201).json({
      message: 'User registered successfully.',
      user
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error during registration: ' + error.message });
  }
}

/**
 * Handles user login.
 */
export async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    // 1. Fetch user by email
    const userResult = await query(
      'SELECT id, email, password_hash, name, role FROM users WHERE email = $1',
      [email]
    );
    const user = userResult.rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // 2. Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // 3. Sign JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error during login: ' + error.message });
  }
}

/**
 * Retrieves authenticated user's profile.
 */
export async function getProfile(req, res) {
  try {
    const userResult = await query(
      'SELECT id, email, name, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    const user = userResult.rows[0];

    if (!user) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    return res.json({ user });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error retrieving profile: ' + error.message });
  }
}

/**
 * Updates the profile of the currently authenticated user.
 * Supports updating name, email, and optionally setting a new password.
 */
export async function updateProfile(req, res) {
  const { name, email, newPassword } = req.body;
  const userId = req.user.id;

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }

  try {
    // 1. Check if email is in use by another user
    const emailCheck = await query('SELECT id FROM users WHERE email = $1 AND id <> $2', [email, userId]);
    if (emailCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Email is already in use by another account.' });
    }

    let updateResult;

    // 2. Hash password if a new one is provided
    if (newPassword && newPassword.trim() !== '') {
      const passwordHash = await bcrypt.hash(newPassword, 10);
      updateResult = await query(
        'UPDATE users SET name = $1, email = $2, password_hash = $3 WHERE id = $4 RETURNING id, email, name, role',
        [name, email, passwordHash, userId]
      );
    } else {
      updateResult = await query(
        'UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING id, email, name, role',
        [name, email, userId]
      );
    }

    return res.json({
      message: 'Profile updated successfully.',
      user: updateResult.rows[0]
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update profile: ' + error.message });
  }
}
