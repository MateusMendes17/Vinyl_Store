// src/controllers/cartController.js
const db = require('../config/db');

// Esta função garante que o resultado é sempre uma Lista (Array) bem formatada
const extractRows = (result) => {
    if (Array.isArray(result) && Array.isArray(result[0])) {
        return result[0]; // Formato do mysql2
    }
    return result; // Formato do mysql normal
};

const cartController = {
    getCart: async (req, res) => {
        try {
            const { userId } = req.params;
            // CORREÇÃO: Removi o v.cover_url daqui!
            const rawResult = await db.query(`
                SELECT c.id as cart_id, c.quantity, v.id as vinyl_id, v.title, v.artist, v.price, v.cover_image 
                FROM cart_items c 
                JOIN vinyls v ON c.vinyl_id = v.id 
                WHERE c.user_id = ?
            `, [userId]);

            const cartItems = extractRows(rawResult) || [];
            res.json(cartItems);
        } catch (error) {
            console.error("Erro no getCart:", error);
            res.status(500).json({ error: error.message });
        }
    },

    addToCart: async (req, res) => {
        try {
            const { userId, vinylId, quantity } = req.body;
            
            // Verifica se o utilizador já tem este disco no carrinho
            const rawExisting = await db.query('SELECT id, quantity FROM cart_items WHERE user_id = ? AND vinyl_id = ?', [userId, vinylId]);
            const existing = extractRows(rawExisting);
            
            if (existing && existing.length > 0) {
                // Se já tem, soma a quantidade
                await db.query('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?', [quantity, existing[0].id]);
            } else {
                // Se não tem, insere de novo
                await db.query('INSERT INTO cart_items (user_id, vinyl_id, quantity) VALUES (?, ?, ?)', [userId, vinylId, quantity]);
            }
            res.status(200).json({ message: 'Added to cart successfully!' });
        } catch (error) {
            console.error("Erro no addToCart:", error);
            res.status(500).json({ error: error.message });
        }
    },

    removeFromCart: async (req, res) => {
        try {
            const { cartId } = req.params;
            await db.query('DELETE FROM cart_items WHERE id = ?', [cartId]);
            res.status(200).json({ message: 'Item removed from cart' });
        } catch (error) {
            console.error("Erro no removeFromCart:", error);
            res.status(500).json({ error: error.message });
        }
    },

    checkout: async (req, res) => {
        try {
            const { userId, address, city, postalCode, country } = req.body;
            
            if (!address || !city || !postalCode || !country) {
                return res.status(400).json({ message: 'Shipping details are required.' });
            }

            // 1. Atualizar morada do utilizador
            await db.query(
                'UPDATE users SET address = ?, city = ?, postal_code = ?, country = ? WHERE id = ?',
                [address, city, postalCode, country, userId]
            );

            // 2. Ler carrinho (agora também pedimos o preço do disco à base de dados)
            const rawItems = await db.query(`
                SELECT c.vinyl_id, c.quantity, v.price 
                FROM cart_items c 
                JOIN vinyls v ON c.vinyl_id = v.id 
                WHERE c.user_id = ?
            `, [userId]);
            const items = extractRows(rawItems);
            
            if (!items || items.length === 0) return res.status(400).json({ message: 'Cart is empty' });
            
            // 3. Calcular Total e Criar Encomenda na tabela 'orders'
            let total = 0;
            items.forEach(item => total += (parseFloat(item.price) * item.quantity));
            
            const [orderResult] = await db.query('INSERT INTO orders (user_id, total) VALUES (?, ?)', [userId, total]);
            const orderId = orderResult.insertId;

            // 4. Inserir itens na tabela 'order_items' e reduzir stock
            for (let item of items) {
                await db.query('INSERT INTO order_items (order_id, vinyl_id, quantity, price) VALUES (?, ?, ?, ?)', 
                    [orderId, item.vinyl_id, item.quantity, item.price]);
                
                await db.query('UPDATE vinyls SET stock_quantity = stock_quantity - ? WHERE id = ?', 
                    [item.quantity, item.vinyl_id]);
            }
            
            // 5. Limpar carrinho
            await db.query('DELETE FROM cart_items WHERE user_id = ?', [userId]);
            
            res.status(200).json({ message: 'Checkout successful!' });
        } catch (error) {
            console.error("Erro no checkout:", error);
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = cartController;