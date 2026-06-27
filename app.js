const express = require("express");
const app = express();
const http = require('http');
const session = require('express-session');
const path = require('path');
const server = http.createServer(app);
require('dotenv').config();
 
// Importar la base de datos
const db = require('./database/db');
 
// ✅ AGREGAR: Motor de layouts para EJS
const ejsLayouts = require('express-ejs-layouts');
 
// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
 
// Configuración de sesiones
app.use(session({
    secret: process.env.SESSION_SECRET || 'barberia_secret_key',
    saveUninitialized: false,
    resave: false,
    cookie: {
        maxAge: 24 * 60 * 60 * 1000,
        httpOnly: true,
        secure: false,
        sameSite: 'lax'
    }
}));
 
// Configuración del motor de vistas
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
 
// ✅ AGREGAR: Activar express-ejs-layouts y definir el layout por defecto
app.use(ejsLayouts);
app.set("layout", "layout"); // usa views/layout.ejs como base
 
// Archivos estáticos
app.use(express.static(path.join(__dirname, 'public')));
app.use('/public', express.static(path.join(__dirname, "public")));
 
// Middleware para pasar la DB a las rutas
app.use((req, res, next) => {
    req.db = db;
    next();
});
 
// Middleware para pasar variables globales
app.use((req, res, next) => {
    res.locals.user = req.session.user;
    res.locals.negocio = {
        nombre: 'Barbería Elegante',
        telefono: '123-456-789',
        direccion: 'Av. Principal 123'
    };
    next();
});
 
// Rutas
const webRouter = require("./routers/web");
app.use("/", webRouter);
 
// Manejo de errores 404 - fallback
app.use((req, res) => {
    // ✅ Las páginas de error NO usan el layout (tienen su propio HTML completo)
    res.status(404).render("404", { 
        layout: false,
        user: req.session.user, 
        negocio: { nombre: 'Barbería Elegante' } 
    });
});
 
// Manejo de errores generales
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    res.status(500).render("500", { 
        layout: false,
        error: err.message, 
        user: req.session.user, 
        negocio: { nombre: 'Barbería Elegante' } 
    });
});
 
// Iniciar servidor
const port = process.env.PORT || 3000;
server.listen(port, () => {
    console.log(`✅ Servidor corriendo en http://localhost:${port}`);
    console.log(`📋 Admin: admin@barberia.com / admin123`);
    console.log(`🎯 Dashboard: http://localhost:${port}/dashboard`);
});