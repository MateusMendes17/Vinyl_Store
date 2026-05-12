// src/controllers/adminController.js
const db = require('../config/db');
const bcrypt = require('bcrypt');

const adminController = {
    // 1. Ir buscar todos os utilizadores
    getAllUsers: async (req, res) => {
        try {
            // Não enviamos a password_hash por segurança!
            const [users] = await db.query('SELECT id, full_name, email, role_id FROM users ORDER BY id DESC');
            res.json(users);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // 2. Mudar o cargo de um utilizador
    updateUserRole: async (req, res) => {
        try {
            const { id } = req.params;
            const { roleId } = req.body;
            
            await db.query('UPDATE users SET role_id = ? WHERE id = ?', [roleId, id]);
            res.json({ message: 'Role updated successfully!' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // 3. Criar um novo utilizador (Admin cria diretamente)
    createUser: async (req, res) => {
        try {
            const { fullName, email, password, roleId } = req.body;
            const hashedPassword = await bcrypt.hash(password, 10);

            const query = 'INSERT INTO users (full_name, email, password_hash, role_id) VALUES (?, ?, ?, ?)';
            await db.query(query, [fullName, email, hashedPassword, roleId]);

            res.status(201).json({ message: 'User created successfully!' });
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ message: 'Email already exists!' });
            }
            res.status(500).json({ error: error.message });
        }
    },

    // 4. APAGAR UTILIZADOR (Com limpeza de carrinho para evitar erro de Foreign Key)
    deleteUser: async (req, res) => {
        try {
            const { id } = req.params;

            // Passo A: Limpar os itens do carrinho deste utilizador primeiro
            // Isto evita o erro de "Integridade Referencial" (Foreign Key Constraint)
            await db.query('DELETE FROM cart_items WHERE user_id = ?', [id]);

            // Passo B: Apagar o utilizador da tabela users
            const [result] = await db.query('DELETE FROM users WHERE id = ?', [id]);

            if (result.affectedRows > 0) {
                res.json({ message: 'User and their cart deleted successfully!' });
            } else {
                res.status(404).json({ message: 'User not found.' });
            }
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = adminController;