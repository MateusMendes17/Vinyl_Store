// src/app.js
const express = require('express');
const path = require('path');
const db = require('./config/db');

// Importação das rotas do backend
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes'); 
const employeeRoutes = require('./routes/employeeRoutes'); // Rota da API dos funcionários
const orderRoutes = require('./routes/orderRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();

// --- MIDDLEWARES ---
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// --- TESTE DE BASE DE DADOS ---
async function testDatabaseConnection() {
    try {
        const [rows] = await db.query('SELECT "Database Online" AS status');
        console.log(`✅ MySQL Status: ${rows[0].status}`);
    } catch (error) {
        console.error('❌ Critical Error: Could not connect to MySQL.');
        console.error(error.message);
    }
}
testDatabaseConnection();

// --- ROTAS DA API (BACKEND) ---
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes); 
app.use('/api/employee', employeeRoutes); // Liga o backend dos funcionários
app.use('/api/user', userRoutes);
app.use('/api/staff', orderRoutes);
// --- ROTAS DO FRONTEND (PÁGINAS HTML) ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/product', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/product.html'));
});




app.get('/shop', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/shop.html'));
});

const cartRoutes = require('./routes/cartRoutes');
app.use('/api/cart', cartRoutes);

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/auth.html'));
});

app.get('/profile', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/profile.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// A NOVA ROTA DO STAFF (Antes do 404!)
app.get('/employee', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/employee.html'));
});

// --- TRATAMENTO DE ERRO 404 (TEM DE SER SEMPRE O ÚLTIMO) ---
app.use((req, res) => {
    res.status(404).send('Página não encontrada (404)');
});

// --- INICIAR SERVIDOR ---
const PORT = 3000;
app.listen(PORT, () => {
    console.log('-------------------------------------------');
    console.log(`🚀 Server running at: http://localhost:${PORT}`);
    console.log('-------------------------------------------');
});