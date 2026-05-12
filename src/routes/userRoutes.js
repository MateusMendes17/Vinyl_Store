// src/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// Rotas da Morada
router.get('/profile/:id', userController.getProfile);
router.post('/profile/shipping/:id', userController.updateShipping);

// ROTAS DAS ENCOMENDAS (Tem de estar cá esta linha!)
router.get('/orders/:id', userController.getOrders);

router.post('/wishlist/toggle', userController.toggleWishlist);
router.get('/wishlist/:id', userController.getWishlist);

module.exports = router;