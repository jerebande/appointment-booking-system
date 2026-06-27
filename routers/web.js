const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/auth');
const TurnoController = require('../controllers/turnos');
const AdminController = require('../controllers/admin');
const ConfigController = require('../controllers/config');
const { isAuthenticated, isAdmin } = require('../middleware/auth');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// Multer para logo
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../public/uploads');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const timestamp = Date.now();
        cb(null, 'logo_' + timestamp + ext);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) cb(null, true);
        else cb(new Error('Solo se permiten imágenes'));
    }
});

const authController = new AuthController();
const turnoController = new TurnoController();
const adminController = new AdminController();
const configController = new ConfigController();

// Middleware para configurar variables globales - CARGA FRESCA EN CADA REQUEST
router.use(async (req, res, next) => {
    try {
        const ConfigModel = require('../models/config');
        const configModel = new ConfigModel();
        const config = await configModel.loadConfig();
        
        res.locals.negocio = config;
    } catch(e) {
        console.error('Error cargando config:', e);
        res.locals.negocio = { 
            nombre: 'Barbería', 
            telefono: '123-456-789', 
            direccion: 'Av. Principal 123',
            logo: null,
            logo_size: 42,
            industry: 'barberia',
            theme: {
                primary: '#c27a2e',
                primaryDark: '#a05f1e',
                primaryLight: '#e8a35e',
                accent: '#2c2c2c'
            },
            industry_icons: {
                nav_icon: 'fas fa-cut',
                stats_icon_1: 'fas fa-cut',
                stats_icon_2: 'fas fa-star',
                stats_icon_3: 'fas fa-shield-alt'
            }
        };
    }
    res.locals.user = req.session.user;
    next();
});

// Página principal
router.get('/', (req, res) => {
    if (req.session.user) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/login');
    }
});

// Dashboard
router.get('/dashboard', isAuthenticated, (req, res) => {
    res.render('dashboard', { user: req.session.user, negocio: res.locals.negocio });
});

// ========== RUTAS DE AUTENTICACIÓN ==========
router.get('/login', authController.showLogin.bind(authController));
router.post('/login', authController.login.bind(authController));
router.get('/register', authController.showRegister.bind(authController));
router.post('/register', authController.register.bind(authController));
router.get('/logout', authController.logout.bind(authController));

// ========== RUTAS DE TURNOS (CLIENTE) ==========
router.get('/turnos/crear', isAuthenticated, turnoController.showCrearTurno.bind(turnoController));
router.post('/turnos/crear', isAuthenticated, turnoController.crearTurno.bind(turnoController));
router.get('/mis-turnos', isAuthenticated, turnoController.misTurnos.bind(turnoController));
router.get('/turnos/cancelar/:id', isAuthenticated, turnoController.cancelarTurno.bind(turnoController));
router.get('/turnos/whatsapp/:id', isAuthenticated, turnoController.enviarWhatsApp.bind(turnoController));
router.get('/turnos/horarios-disponibles', isAuthenticated, turnoController.getHorariosDisponiblesAJAX.bind(turnoController));
router.get('/turnos/ocupados', isAuthenticated, turnoController.getHorariosOcupadosAJAX.bind(turnoController));

// ========== RUTAS DE ADMIN ==========
// Turnos admin
router.get('/admin/turnos', isAdmin, adminController.dashboard.bind(adminController));
router.get('/admin/turnos/fecha', isAdmin, adminController.getTurnosByFecha.bind(adminController));
router.post('/admin/turnos/estado', isAdmin, adminController.updateEstado.bind(adminController));
router.post('/admin/turnos/estado/ajax', isAdmin, adminController.updateEstadoAJAX.bind(adminController));

// Configuración del negocio
router.get('/admin/config', isAdmin, configController.showConfig.bind(configController));
router.post('/admin/config/update', isAdmin, configController.updateConfig.bind(configController));
router.post('/admin/config/horarios', isAdmin, configController.updateHorarios.bind(configController));
router.post('/admin/config/logo', isAdmin, upload.single('logo'), configController.updateLogo.bind(configController));
router.post('/admin/config/logo/eliminar', isAdmin, configController.deleteLogo.bind(configController));
router.post('/admin/config/logo-size', isAdmin, configController.updateLogoSize.bind(configController));
router.post('/admin/config/stats', isAdmin, configController.updateStats.bind(configController));

// NUEVA RUTA: Cambiar industria/tema del negocio
router.post('/admin/config/industry', isAdmin, configController.updateIndustry.bind(configController));

// Horarios
router.get('/admin/horarios', isAdmin, configController.showHorarios.bind(configController));

// ========== RUTA DE PRUEBA ==========
router.get('/test', (req, res) => {
    res.send('El servidor funciona correctamente');
});

// ========== MANEJO DE ERROR 404 ==========
router.use((req, res) => {
    res.status(404).render('404', {
        layout: false,
        user: req.session.user,
        negocio: res.locals.negocio
    });
});

module.exports = router;