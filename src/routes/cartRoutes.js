// src/routes/cartRoutes.js
const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');

router.get('/:userId', cartController.getCart);
router.post('/add', cartController.addToCart);
router.delete('/:cartId', cartController.removeFromCart);
router.post('/checkout', cartController.checkout);

module.exports = router;