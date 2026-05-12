// src/controllers/employeeController.js
const db = require('../config/db');

const employeeController = {
    getCustomers: async (req, res) => {
        try {
            const [customers] = await db.query('SELECT id, full_name, email FROM users WHERE role_id = 3 ORDER BY id DESC');
            res.json(customers);
        } catch (error) {
            console.error("Erro no getCustomers:", error);
            res.status(500).json({ error: error.message });
        }
    },

    getVinyls: async (req, res) => {
        try {
            const [vinyls] = await db.query('SELECT * FROM vinyls ORDER BY id DESC');
            res.json(vinyls);
        } catch (error) {
            console.error("Erro no getVinyls:", error);
            res.status(500).json({ error: error.message });
        }
    },

    addVinyl: async (req, res) => {
        try {
            const { title, artist, price, stock_quantity } = req.body;
            let cover_image = null;

            if (req.file) {
                cover_image = '/uploads/' + req.file.filename;
            }

            await db.query(
                'INSERT INTO vinyls (title, artist, price, stock_quantity, cover_image) VALUES (?, ?, ?, ?, ?)', 
                [title, artist, price, stock_quantity || 0, cover_image]
            );
            res.status(201).json({ message: 'Vinyl added successfully!' });
        } catch (error) {
            console.error("❌ ERRO AO ADICIONAR VINIL:", error);
            res.status(500).json({ error: error.message });
        }
    },

    // --- NOVA FUNÇÃO: EDITAR VINIL ---
    updateVinyl: async (req, res) => {
        try {
            const { id } = req.params;
            const { title, artist, price, stock_quantity } = req.body;
            let cover_image = null;

            // Se o utilizador enviou uma nova imagem, atualizamos a imagem também
            if (req.file) {
                cover_image = '/uploads/' + req.file.filename;
                await db.query(
                    'UPDATE vinyls SET title = ?, artist = ?, price = ?, stock_quantity = ?, cover_image = ? WHERE id = ?',
                    [title, artist, price, stock_quantity, cover_image, id]
                );
            } else {
                // Se não enviou imagem, atualizamos apenas o texto
                await db.query(
                    'UPDATE vinyls SET title = ?, artist = ?, price = ?, stock_quantity = ? WHERE id = ?',
                    [title, artist, price, stock_quantity, id]
                );
            }
            res.json({ message: 'Vinyl updated successfully!' });
        } catch (error) {
            console.error("❌ ERRO AO EDITAR VINIL:", error);
            res.status(500).json({ error: error.message });
        }
    },

    deleteVinyl: async (req, res) => {
        try {
            const { id } = req.params;
            await db.query('DELETE FROM vinyls WHERE id = ?', [id]);
            res.json({ message: 'Vinyl deleted successfully!' });
        } catch (error) {
            console.error("Erro no deleteVinyl:", error);
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = employeeController;