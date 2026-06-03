import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import { register, login, getProfile, updateProfile } from './controllers/auth.js';
import { getProducts, createProduct, updateProduct, deleteProduct } from './controllers/products.js';
import { placeOrder, getOrders, updateOrderStatus } from './controllers/orders.js';
import { authenticateToken, requireRole } from './middleware/auth.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Auth
app.post('/api/auth/register', register);
app.post('/api/auth/login', login);
app.get('/api/auth/profile', authenticateToken, getProfile);
app.put('/api/auth/profile', authenticateToken, updateProfile);

// Products
app.get('/api/products', authenticateToken, getProducts);
app.post('/api/products', authenticateToken, requireRole('ADMIN'), createProduct);
app.put('/api/products/:id', authenticateToken, requireRole('ADMIN'), updateProduct);
app.delete('/api/products/:id', authenticateToken, requireRole('ADMIN'), deleteProduct);

// Orders
app.post('/api/orders', authenticateToken, requireRole('SELLER'), placeOrder);
app.get('/api/orders', authenticateToken, getOrders);
app.put('/api/orders/:id/status', authenticateToken, requireRole('ADMIN'), updateOrderStatus);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

export default app;
