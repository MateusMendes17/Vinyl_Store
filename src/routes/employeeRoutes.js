// src/routes/employeeRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const employeeController = require('../controllers/employeeController');

// Garante que a pasta uploads existe
const uploadDir = path.join(__dirname, '../../public/uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configuração do Multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Rotas de Clientes
router.get('/customers', employeeController.getCustomers);

// Rotas de Vinis
router.get('/vinyls', employeeController.getVinyls);
router.post('/vinyls', upload.single('cover_image'), employeeController.addVinyl);

// --- NOVA ROTA PARA EDITAR VINIL ---
router.put('/vinyls/:id', upload.single('cover_image'), employeeController.updateVinyl);

router.delete('/vinyls/:id', employeeController.deleteVinyl);

module.exports = router;