// src/routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

// Define as rotas do painel de admin
router.get('/users', adminController.getAllUsers);
router.put('/users/:id/role', adminController.updateUserRole);
router.post('/users', adminController.createUser);
router.delete('/users/:id', adminController.deleteUser);

module.exports = router;