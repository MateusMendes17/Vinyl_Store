// src/controllers/userController.js
const db = require('../config/db');

const userController = {
    // 1. Ler os dados de envio quando a página de perfil carrega
    getProfile: async (req, res) => {
        try {
            const { id } = req.params;
            const [rows] = await db.query('SELECT address, city, postal_code, country FROM users WHERE id = ?', [id]);
            
            if (rows.length > 0) {
                res.json(rows[0]);
            } else {
                res.status(404).json({ message: "Utilizador não encontrado" });
            }
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // 2. Guardar os novos dados de envio na base de dados
    updateShipping: async (req, res) => {
        try {
            const { id } = req.params;
            const { address, city, postalCode, country } = req.body;
            
            await db.query(
                'UPDATE users SET address = ?, city = ?, postal_code = ?, country = ? WHERE id = ?',
                [address, city, postalCode, country, id]
            );
            
            res.json({ message: "Morada guardada com sucesso!" });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // 3. Buscar o histórico de encomendas e os respetivos discos (NOVO)
    getOrders: async (req, res) => {
        try {
            const { id } = req.params;
            
            // Vai buscar as encomendas do utilizador (da mais recente para a mais antiga)
            const [orders] = await db.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [id]);
            
            // Para cada encomenda, vai buscar os discos que estão lá dentro
            for (let order of orders) {
                const [items] = await db.query(`
                    SELECT oi.quantity, oi.price, v.title, v.artist, v.cover_image 
                    FROM order_items oi 
                    JOIN vinyls v ON oi.vinyl_id = v.id 
                    WHERE oi.order_id = ?
                `, [order.id]);
                order.items = items;
            }
            
            res.json(orders);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    toggleWishlist: async (req, res) => {
        try {
            const { userId, vinylId } = req.body;
            // Verificar se já existe
            const [existing] = await db.query('SELECT id FROM wishlist WHERE user_id = ? AND vinyl_id = ?', [userId, vinylId]);
            
            if (existing.length > 0) {
                await db.query('DELETE FROM wishlist WHERE user_id = ? AND vinyl_id = ?', [userId, vinylId]);
                return res.json({ status: 'removed', message: "Removed from favorites" });
            } else {
                await db.query('INSERT INTO wishlist (user_id, vinyl_id) VALUES (?, ?)', [userId, vinylId]);
                return res.json({ status: 'added', message: "Added to favorites" });
            }
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Buscar a lista de favoritos do utilizador
    getWishlist: async (req, res) => {
        try {
            const { id } = req.params;
            const [items] = await db.query(`
                SELECT v.* FROM wishlist w
                JOIN vinyls v ON w.vinyl_id = v.id
                WHERE w.user_id = ?
            `, [id]);
            res.json(items);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = userController;