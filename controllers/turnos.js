const TurnoModel = require('../models/turno');
const ConfigModel = require('../models/config');
const fs = require('fs');
const path = require('path');

class TurnoController {
    constructor() {
        this.turnoModel = new TurnoModel();
        this.configModel = new ConfigModel();
    }

    loadConfig() {
        try {
            const configPath = path.join(__dirname, '../config/negocio-config.json');
            if (fs.existsSync(configPath)) {
                return JSON.parse(fs.readFileSync(configPath, 'utf8'));
            }
        } catch(e) {}
        return { nombre: 'Barbería', whatsappNumber: '' };
    }

    async showCrearTurno(req, res) {
        try {
            const negocio = await this.configModel.loadConfig();
            const horarios = await this.getHorariosDisponibles();
            res.render('turnos/crear', { 
                user: req.session.user, 
                negocio, 
                horarios,
                error: req.session.error,
                success: req.session.success
            });
            req.session.error = null;
            req.session.success = null;
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al cargar la página';
            res.redirect('/dashboard');
        }
    }

    generarHorarios() {
        const horarios = [];
        for (let i = 9; i <= 20; i++) {
            horarios.push(`${i.toString().padStart(2, '0')}:00`);
            if (i !== 20) horarios.push(`${i.toString().padStart(2, '0')}:30`);
        }
        return horarios;
    }

    async getHorariosDisponibles(fecha = null) {
        let horariosBase = [];
        
        try {
            if (fecha) {
                // Si hay fecha específica, obtener horarios de ese día
                const [anio, mes, dia] = fecha.split('-').map(Number);
                const fechaObj = new Date(anio, mes - 1, dia);
                const diasSemana = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
                const diaSemana = diasSemana[fechaObj.getDay()];
                horariosBase = await this.configModel.getHorariosPorDia(diaSemana, fecha);
            } else {
                // Si no hay fecha, obtener horarios de un día hábil cualquiera
                const config = await this.configModel.loadConfig();
                const diasDisponibles = config.dias_disponibles || ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
                
                for (const dia of diasDisponibles) {
                    const horarios = await this.configModel.getHorariosPorDia(dia);
                    if (horarios && horarios.length > 0) {
                        horariosBase = horarios;
                        break;
                    }
                }
            }
        } catch (error) {
            console.error('Error en getHorariosDisponibles:', error);
            // Fallback a horarios por defecto
            horariosBase = this.generarHorarios();
        }
        
        // Si no hay horarios, usar los genéricos
        if (!horariosBase || horariosBase.length === 0) {
            horariosBase = this.generarHorarios();
        }
        
        return horariosBase;
    }

    async getHorariosDisponiblesAJAX(req, res) {
        const { fecha } = req.query;
        
        try {
            const [anio, mes, dia] = fecha.split('-').map(Number);
            const fechaObj = new Date(anio, mes - 1, dia);
            const diasSemana = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
            const diaSemana = diasSemana[fechaObj.getDay()];
            const horarios = await this.configModel.getHorariosPorDia(diaSemana, fecha);
            const esFeriado = await this.configModel.esFeriado(fecha);
            res.json({ success: true, horarios, esFeriado });
        } catch (error) {
            console.error('Error en getHorariosDisponiblesAJAX:', error);
            res.json({ success: false, error: error.message, horarios: this.generarHorarios() });
        }
    }

    async getHorariosOcupadosAJAX(req, res) {
        const { fecha } = req.query;
        try {
            const horariosOcupados = await this.turnoModel.getHorariosOcupados(fecha);
            res.json({ success: true, ocupados: horariosOcupados.map(h => h.substring(0, 5)) });
        } catch (error) {
            console.error("Error en getHorariosOcupadosAJAX:", error);
            res.json({ success: false, ocupados: [] });
        }
    }

    async crearTurno(req, res) {
        const { nombre_cliente, fecha, hora, telefono } = req.body;
        const usuarioId = req.session.user.id;
        
        try {
            // Verificar si el negocio está abierto en esa fecha y hora
            const estaAbierto = await this.configModel.estaAbierto(fecha, hora);
            
            if (!estaAbierto) {
                req.session.error = 'El negocio no está abierto en ese horario. Por favor, elegí otro horario';
                return res.redirect('/turnos/crear');
            }
            
            // Verificar si el horario está ocupado
            const horariosOcupados = await this.turnoModel.getHorariosOcupados(fecha);
            
            const horaCorta = hora.substring(0, 5);
            const ocupado = horariosOcupados.some(h => h.substring(0, 5) === horaCorta);
            if (ocupado) {
                req.session.error = 'Este horario ya está ocupado. Por favor, elegí otro';
                return res.redirect('/turnos/crear');
            }
            
            await this.turnoModel.create(usuarioId, nombre_cliente, fecha, hora, telefono);
            req.session.success = 'Turno creado exitosamente';
            res.redirect('/mis-turnos');
        } catch (error) {
            console.error(error);
            if (error.code === 'ER_DUP_ENTRY') {
                req.session.error = 'Este horario ya está ocupado. Por favor, elegí otro';
            } else {
                req.session.error = 'Error al crear el turno';
            }
            res.redirect('/turnos/crear');
        }
    }

    async misTurnos(req, res) {
        try {
            const turnos = await this.turnoModel.getByUsuario(req.session.user.id);
            const negocio = this.loadConfig();
            
            // Formatear fechas para mostrar
            turnos.forEach(turno => {
                if (turno.fecha) {
                    const fechaObj = new Date(turno.fecha);
                    if (!isNaN(fechaObj.getTime())) {
                        turno.fecha_formateada = fechaObj.toLocaleDateString('es-AR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                        });
                    } else {
                        turno.fecha_formateada = turno.fecha;
                    }
                }
            });
            
            res.render('turnos/listar', { 
                user: req.session.user, 
                negocio, 
                turnos,
                error: req.session.error,
                success: req.session.success
            });
            req.session.error = null;
            req.session.success = null;
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al cargar tus turnos';
            res.redirect('/dashboard');
        }
    }

    async cancelarTurno(req, res) {
        const { id } = req.params;
        
        try {
            const turno = await this.turnoModel.getById(id);
            
            if (!turno || turno.usuario_id !== req.session.user.id) {
                req.session.error = 'No puedes cancelar este turno';
                return res.redirect('/mis-turnos');
            }
            
            await this.turnoModel.updateEstado(id, 'cancelado');
            req.session.success = 'Turno cancelado exitosamente';
            res.redirect('/mis-turnos');
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al cancelar el turno';
            res.redirect('/mis-turnos');
        }
    }

    async enviarWhatsApp(req, res) {
        const { id } = req.params;
        
        try {
            const turno = await this.turnoModel.getById(id);
            const negocio = this.loadConfig();
            
            if (!turno) {
                req.session.error = 'Turno no encontrado';
                return res.redirect('/mis-turnos');
            }
            
            // Formatear fecha para el mensaje
            let fechaFormateada = turno.fecha;
            if (turno.fecha) {
                const fechaObj = new Date(turno.fecha);
                if (!isNaN(fechaObj.getTime())) {
                    fechaFormateada = fechaObj.toLocaleDateString('es-AR');
                }
            }
            
            const esAdmin = req.session.user && req.session.user.rol === 'admin';

            let mensaje;
            if (esAdmin) {
                // Admin le escribe al cliente: recordatorio formal
                mensaje = `Hola ${turno.nombre_cliente} 👋, te recordamos que tenés un turno reservado en *${negocio.nombre}* para el *${fechaFormateada}* a las *${turno.hora}*.\n\nSi necesitás cancelar o reprogramar, avisanos con anticipación.\n\n¡Te esperamos! ✂️`;
            } else {
                // Cliente le escribe al negocio: consulta/confirmación
                mensaje = `Hola *${negocio.nombre}*! 👋 Soy *${turno.nombre_cliente}* y tengo un turno agendado para el *${fechaFormateada}* a las *${turno.hora}*. Quería confirmar que está todo bien. ¡Gracias! 😊`;
            }

            // Admin escribe al teléfono del cliente; cliente escribe al número del negocio
            const telefono = esAdmin
                ? (turno.telefono || negocio.whatsappNumber)
                : negocio.whatsappNumber;

            const url = `https://wa.me/${telefono.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(mensaje)}`;
            
            res.redirect(url);
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al enviar WhatsApp';
            res.redirect('/mis-turnos');
        }
    }
}

module.exports = TurnoController;