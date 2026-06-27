const UsuarioModel = require('../models/usuario');
const fs = require('fs');
const path = require('path');

class AuthController {
    constructor() {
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

    showLogin(req, res) {
        const negocio = this.loadConfig();
        res.render('login', { user: req.session.user, negocio, error: req.session.error });
        req.session.error = null;
    }

    async login(req, res) {
        const { email, password } = req.body;
        
        try {
            const user = await this.usuarioModel.findByEmail(email);
            
            if (!user) {
                req.session.error = 'Email o contraseña incorrectos';
                return res.redirect('/login');
            }
            
            const isValid = await this.usuarioModel.verifyPassword(password, user.password);
            
            if (!isValid) {
                req.session.error = 'Email o contraseña incorrectos';
                return res.redirect('/login');
            }
            
            req.session.user = {
                id: user.id,
                email: user.email,
                nombre: user.nombre,
                rol: user.rol
            };
            
            res.redirect('/dashboard');
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al iniciar sesión';
            res.redirect('/login');
        }
    }

    showRegister(req, res) {
        const negocio = this.loadConfig();
        res.render('registro', { user: req.session.user, negocio, error: req.session.error });
        req.session.error = null;
    }

    async register(req, res) {
        const { nombre, email, password, confirm_password } = req.body;
        
        if (password !== confirm_password) {
            req.session.error = 'Las contraseñas no coinciden';
            return res.redirect('/register');
        }
        
        try {
            const existingUser = await this.usuarioModel.findByEmail(email);
            
            if (existingUser) {
                req.session.error = 'El email ya está registrado';
                return res.redirect('/register');
            }
            
            await this.usuarioModel.create(email, password, nombre);
            req.session.success = 'Registro exitoso. Inicia sesión';
            res.redirect('/login');
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al registrar usuario';
            res.redirect('/register');
        }
    }

    async logout(req, res) {
        req.session.destroy();
        res.redirect('/login');
    }
}

module.exports = AuthController;