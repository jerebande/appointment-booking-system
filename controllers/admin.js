const TurnoModel = require('../models/turno');
const UsuarioModel = require('../models/usuario');
const fs = require('fs');
const path = require('path');

class AdminController {
    constructor() {
        this.turnoModel = new TurnoModel();
        this.usuarioModel = new UsuarioModel();
    }

    loadConfig() {
        try {
            const configPath = path.join(__dirname, '../config/negocio-config.json');
            if (fs.existsSync(configPath)) {
                return JSON.parse(fs.readFileSync(configPath, 'utf8'));
            }
        } catch(e) {}
        return { nombre: 'Barbería' };
    }

    async dashboard(req, res) {
        try {
            const hoy = new Date().toISOString().split('T')[0];
            const turnosHoy = await this.turnoModel.getByFecha(hoy);
            const totalTurnos = await this.turnoModel.getAll();
            const usuarios = await this.usuarioModel.getAll();
            const negocio = this.loadConfig();
            
            const estadisticas = {
                pendientes: turnosHoy.filter(t => t.estado === 'pendiente').length,
                atendidos: turnosHoy.filter(t => t.estado === 'atendido').length,
                totalHoy: turnosHoy.length,
                totalGeneral: totalTurnos.length,
                usuarios: usuarios.length
            };
            
            res.render('admin/turnos', {
                user: req.session.user,
                negocio,
                turnos: turnosHoy,
                estadisticas,
                error: req.session.error,
                success: req.session.success
            });
            req.session.error = null;
            req.session.success = null;
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al cargar el dashboard';
            res.redirect('/dashboard');
        }
    }

    async getTurnosByFecha(req, res) {
        const { fecha } = req.query;
        
        try {
            const turnos = await this.turnoModel.getByFecha(fecha);
            res.json({ success: true, turnos });
        } catch (error) {
            res.json({ success: false, error: error.message });
        }
    }

    async updateEstado(req, res) {
        const { id, estado } = req.body;
        
        try {
            await this.turnoModel.updateEstado(id, estado);
            req.session.success = 'Estado actualizado correctamente';
            res.redirect('/admin/turnos');
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al actualizar el estado';
            res.redirect('/admin/turnos');
        }
    }

    async updateEstadoAJAX(req, res) {
        const { id, estado } = req.body;
        
        try {
            await this.turnoModel.updateEstado(id, estado);
            res.json({ success: true });
        } catch (error) {
            res.json({ success: false, error: error.message });
        }
    }
}

module.exports = AdminController;