const pool = require('../database/db');

class TurnoModel {
    async create(usuarioId, nombreCliente, fecha, hora, telefono) {
        hora = (hora || '').toString().substring(0, 5);
        const sql = 'INSERT INTO turnos (usuario_id, nombre_cliente, fecha, hora, telefono, estado) VALUES (?, ?, ?, ?, ?, ?)';
        const [result] = await pool.promise().execute(sql, [usuarioId, nombreCliente, fecha, hora, telefono, 'pendiente']);
        return result;
    }

    async getByUsuario(usuarioId) {
        const sql = 'SELECT * FROM turnos WHERE usuario_id = ? ORDER BY fecha DESC, hora ASC';
        const [rows] = await pool.promise().execute(sql, [usuarioId]);
        return rows;
    }

    async getAll(fecha = null) {
        let sql = 'SELECT t.*, u.nombre as usuario_nombre FROM turnos t LEFT JOIN usuarios u ON t.usuario_id = u.id';
        let params = [];
        
        if (fecha) {
            sql += ' WHERE t.fecha = ?';
            params.push(fecha);
        }
        
        sql += ' ORDER BY t.fecha DESC, t.hora ASC';
        const [rows] = await pool.promise().execute(sql, params);
        return rows;
    }

    async getByFecha(fecha) {
        const sql = 'SELECT t.*, u.nombre as usuario_nombre FROM turnos t LEFT JOIN usuarios u ON t.usuario_id = u.id WHERE t.fecha = ? ORDER BY t.hora ASC';
        const [rows] = await pool.promise().execute(sql, [fecha]);
        return rows;
    }

    async getById(id) {
        const sql = 'SELECT t.*, u.nombre as usuario_nombre FROM turnos t LEFT JOIN usuarios u ON t.usuario_id = u.id WHERE t.id = ?';
        const [rows] = await pool.promise().execute(sql, [id]);
        return rows[0];
    }

    async updateEstado(id, estado) {
        const sql = 'UPDATE turnos SET estado = ? WHERE id = ?';
        return pool.promise().execute(sql, [estado, id]);
    }

    async delete(id) {
        const sql = 'DELETE FROM turnos WHERE id = ?';
        return pool.promise().execute(sql, [id]);
    }

    async getHorariosOcupados(fecha) {
        const sql = 'SELECT hora FROM turnos WHERE fecha = ? AND estado != "cancelado"';
        const [rows] = await pool.promise().execute(sql, [fecha]);
        return rows.map(r => (r.hora || '').toString().substring(0, 5));
    }
}

module.exports = TurnoModel;