function isAuthenticated(req, res, next) {
    if (req.session.user) {
        return next();
    }
    req.session.error = 'Por favor, inicia sesión para continuar';
    res.redirect('/login');
}

function isAdmin(req, res, next) {
    if (req.session.user && req.session.user.rol === 'admin') {
        return next();
    }
    req.session.error = 'No tienes permisos para acceder a esta página';
    res.redirect('/dashboard');
}

module.exports = { isAuthenticated, isAdmin };