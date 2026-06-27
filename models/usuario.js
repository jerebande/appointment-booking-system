const pool = require('../database/db');
const bcrypt = require('bcryptjs');

class UsuarioModel {
    async create(email, password, nombre) {
        const hashedPassword = await bcrypt.hash(password, 10);
        const sql = 'INSERT INTO usuarios (email, password, nombre, rol) VALUES (?, ?, ?, ?)';
        const rol = 'cliente';
        const [result] = await pool.promise().execute(sql, [email, hashedPassword, nombre, rol]);
        return result;
    }

    async findByEmail(email) {
        const sql = 'SELECT * FROM usuarios WHERE email = ?';
        const [rows] = await pool.promise().execute(sql, [email]);
        return rows[0];
    }

    async findById(id) {
        const sql = 'SELECT id, email, nombre, rol, created_at FROM usuarios WHERE id = ?';
        const [rows] = await pool.promise().execute(sql, [id]);
        return rows[0];
    }

    async getAll() {
        const sql = 'SELECT id, email, nombre, rol, created_at FROM usuarios ORDER BY created_at DESC';
        const [rows] = await pool.promise().execute(sql);
        return rows;
    }

    async updateRol(id, rol) {
        const sql = 'UPDATE usuarios SET rol = ? WHERE id = ?';
        return pool.promise().execute(sql, [rol, id]);
    }

    async verifyPassword(password, hashedPassword) {
        return bcrypt.compare(password, hashedPassword);
    }
}

module.exports = UsuarioModel;