const db = require('../config/db');
const bcrypt = require('bcrypt');

const authController = {
    // 1. Register a new user
    register: async (req, res) => {
        try {
            const { fullName, email, password, roleId } = req.body;

            // Hash the password for security
            const saltRounds = 10;
            const hashedPassword = await bcrypt.hash(password, saltRounds);

            // Insert into MySQL
            const query = `
                INSERT INTO users (full_name, email, password_hash, role_id) 
                VALUES (?, ?, ?, ?)
            `;
            
            await db.query(query, [fullName, email, hashedPassword, roleId]);

            res.status(201).json({ message: 'User registered successfully!' });
        } catch (error) {
            // Se o email já existir, o MySQL vai dar erro de 'Duplicate entry'
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ message: 'Email already in use.' });
            }
            res.status(500).json({ error: error.message });
        }
    },

    // 2. Login user
    login: async (req, res) => {
        try {
            const { email, password } = req.body;

            // Find user by email
            const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
            
            if (users.length === 0) {
                return res.status(404).json({ message: 'User not found' });
            }

            const user = users[0];

            // Check if password matches the hash
            const isMatch = await bcrypt.compare(password, user.password_hash);
            
            if (!isMatch) {
                return res.status(401).json({ message: 'Invalid credentials' });
            }

            // Return success with user data (excluding the password)
            res.json({ 
                message: 'Login successful', 
                user: { 
                    id: user.id, 
                    name: user.full_name, 
                    role: user.role_id,
                    email: user.email
                } 
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // 3. Update User Profile (Name and Password only)
    // 3. Update User Profile (Name, Email and Password)
    updateProfile: async (req, res) => {
        try {
            const { id, fullName, email, currentPassword, newPassword } = req.body;

            // 1. Procurar o utilizador na base de dados para ter a password_hash atual
            const [users] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
            if (users.length === 0) {
                return res.status(404).json({ message: 'User not found' });
            }
            const user = users[0];

            let query, params;

            // 2. Se o utilizador preencheu uma nova password, exige a password atual
            if (newPassword && newPassword.trim() !== "") {
                if (!currentPassword) {
                    return res.status(400).json({ message: 'Current password is required to change to a new password.' });
                }

                // Verifica se a password atual bate certo
                const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
                if (!isMatch) {
                    return res.status(401).json({ message: 'Incorrect current password.' });
                }

                // Encripta a nova password
                const hashedNewPassword = await bcrypt.hash(newPassword, 10);
                query = 'UPDATE users SET full_name = ?, email = ?, password_hash = ? WHERE id = ?';
                params = [fullName, email, hashedNewPassword, id];
            } else {
                // 3. Se não quer mudar a password, atualiza apenas Nome e Email
                query = 'UPDATE users SET full_name = ?, email = ? WHERE id = ?';
                params = [fullName, email, id];
            }

            // 4. Grava na base de dados
            await db.query(query, params);
            
            // Devolve os dados atualizados para o Front-end
            res.json({ 
                message: 'Profile updated successfully!', 
                user: { id, name: fullName, email, role: user.role_id } 
            });

        } catch (error) {
            // Tratamento caso o email escolhido já exista na base de dados
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ message: 'Email already in use by another account.' });
            }
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = authController;