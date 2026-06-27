const ConfigModel = require('../models/config');
const fs = require('fs');
const path = require('path');

class ConfigController {
    constructor() {
        this.configModel = new ConfigModel();
    }

    async showConfig(req, res) {
        try {
            const config = await this.configModel.loadConfig();
            const negocio = config;
            
            res.render('admin/config', {
                user: req.session.user,
                negocio,
                config,
                error: req.session.error,
                success: req.session.success
            });
            req.session.error = null;
            req.session.success = null;
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al cargar la configuración';
            res.redirect('/admin/turnos');
        }
    }

    async showHorarios(req, res) {
        try {
            const config = await this.configModel.loadConfig();
            const negocio = config;

            res.render('admin/horarios', {
                user: req.session.user,
                negocio,
                config,
                error: req.session.error,
                success: req.session.success
            });
            req.session.error = null;
            req.session.success = null;
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al cargar los horarios';
            res.redirect('/admin/turnos');
        }
    }

    async updateHorarios(req, res) {
        try {
            const horarios = req.body.horarios;
            const feriados = req.body.feriados;
            if (!horarios || typeof horarios !== 'object') {
                return res.status(400).json({ success: false, error: 'Datos de horarios inválidos' });
            }
            await this.configModel.updateHorarios(horarios, feriados);
            return res.json({ success: true });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ success: false, error: error.message });
        }
    }

    async updateConfig(req, res) {
        try {
            const { nombre, direccion, telefono, whatsappNumber, intervalo_minutos } = req.body;
            const config = await this.configModel.loadConfig();
            config.nombre = nombre;
            config.direccion = direccion;
            config.telefono = telefono;
            config.whatsappNumber = whatsappNumber;
            config.intervalo_minutos = parseInt(intervalo_minutos) || 30;
            await this.configModel.saveConfig(config);
            req.session.success = 'Configuración actualizada correctamente';
            res.redirect('/admin/config');
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al actualizar la configuración';
            res.redirect('/admin/config');
        }
    }

    async updateLogo(req, res) {
        try {
            const config = await this.configModel.loadConfig();
            
            if (req.file) {
                if (config.logo) {
                    const oldPath = path.join(__dirname, '../public', config.logo);
                    if (fs.existsSync(oldPath)) {
                        try { fs.unlinkSync(oldPath); } catch(e) { console.error('Error eliminando logo anterior:', e); }
                    }
                }
                config.logo = '/uploads/' + req.file.filename;
                await this.configModel.saveConfig(config);
                req.session.success = 'Logo actualizado correctamente';
            } else {
                req.session.error = 'No se recibió ninguna imagen';
            }
            
            res.redirect('/admin/config');
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al subir el logo';
            res.redirect('/admin/config');
        }
    }

    async deleteLogo(req, res) {
        try {
            const config = await this.configModel.loadConfig();
            
            if (config.logo) {
                const logoPath = path.join(__dirname, '../public', config.logo);
                if (fs.existsSync(logoPath)) {
                    try { fs.unlinkSync(logoPath); } catch(e) { console.error('Error eliminando archivo de logo:', e); }
                }
                config.logo = null;
                await this.configModel.saveConfig(config);
                req.session.success = 'Logo eliminado correctamente';
            } else {
                req.session.error = 'No hay logo para eliminar';
            }
            
            res.redirect('/admin/config');
        } catch (error) {
            console.error(error);
            req.session.error = 'Error al eliminar el logo';
            res.redirect('/admin/config');
        }
    }

    async updateLogoSize(req, res) {
        try {
            const { logo_size } = req.body;
            const size = parseInt(logo_size);
            if (isNaN(size) || size < 24 || size > 80) {
                return res.status(400).json({ success: false, error: 'Tamaño inválido (24–80px)' });
            }
            const config = await this.configModel.loadConfig();
            config.logo_size = size;
            await this.configModel.saveConfig(config);
            res.json({ success: true, logo_size: size });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: error.message });
        }
    }

    // Actualiza los stats editables del dashboard (calificación, calidad, iconos)
    async updateStats(req, res) {
        try {
            console.log('Recibida petición updateStats:', req.body);
            const { 
                stat_calificacion, 
                stat_calidad, 
                stat_calidad_label,
                stat_atencion_icono,
                stat_calificacion_icono,
                stat_calidad_icono 
            } = req.body;
            
            const config = await this.configModel.loadConfig();

            if (stat_calificacion !== undefined) config.stat_calificacion = stat_calificacion;
            if (stat_calidad !== undefined) config.stat_calidad = stat_calidad;
            if (stat_calidad_label !== undefined) config.stat_calidad_label = stat_calidad_label;
            
            // Guardar iconos
            if (stat_atencion_icono !== undefined) config.stat_atencion_icono = stat_atencion_icono;
            if (stat_calificacion_icono !== undefined) config.stat_calificacion_icono = stat_calificacion_icono;
            if (stat_calidad_icono !== undefined) config.stat_calidad_icono = stat_calidad_icono;

            await this.configModel.saveConfig(config);
            return res.json({ success: true });
        } catch (error) {
            console.error('Error en updateStats:', error);
            return res.status(500).json({ success: false, error: error.message });
        }
    }

    // NUEVO: Actualizar industria/tema del negocio
    async updateIndustry(req, res) {
        try {
            const { industry } = req.body;
            
            // Definición de temas por industria
            const themes = {
                barberia: {
                    primary: '#c27a2e',
                    primaryDark: '#a05f1e',
                    primaryLight: '#e8a35e',
                    accent: '#2c2c2c',
                    icons: {
                        nav_icon: 'fas fa-cut',
                        stats_icon_1: 'fas fa-cut',
                        stats_icon_2: 'fas fa-star',
                        stats_icon_3: 'fas fa-shield-alt'
                    },
                    descriptions: {
                        quality_label: 'Calidad garantizada',
                        attention_text: 'Atención',
                        stat_calidad: 'Pro'
                    }
                },
                farmacia: {
                    primary: '#2e7d32',
                    primaryDark: '#1b5e20',
                    primaryLight: '#4caf50',
                    accent: '#1565c0',
                    icons: {
                        nav_icon: 'fas fa-capsules',
                        stats_icon_1: 'fas fa-prescription-bottle',
                        stats_icon_2: 'fas fa-star',
                        stats_icon_3: 'fas fa-shield-virus'
                    },
                    descriptions: {
                        quality_label: 'Productos certificados',
                        attention_text: 'Atención farmacéutica',
                        stat_calidad: 'Premium'
                    }
                },
                clinica: {
                    primary: '#0288d1',
                    primaryDark: '#01579b',
                    primaryLight: '#4fc3f7',
                    accent: '#7b1fa2',
                    icons: {
                        nav_icon: 'fas fa-hospital-user',
                        stats_icon_1: 'fas fa-stethoscope',
                        stats_icon_2: 'fas fa-star',
                        stats_icon_3: 'fas fa-heartbeat'
                    },
                    descriptions: {
                        quality_label: 'Excelencia médica',
                        attention_text: 'Atención médica',
                        stat_calidad: 'Excelencia'
                    }
                },
                veterinaria: {
                    primary: '#8d6e63',
                    primaryDark: '#5d4037',
                    primaryLight: '#bcaaa4',
                    accent: '#ff8f00',
                    icons: {
                        nav_icon: 'fas fa-paw',
                        stats_icon_1: 'fas fa-dog',
                        stats_icon_2: 'fas fa-star',
                        stats_icon_3: 'fas fa-syringe'
                    },
                    descriptions: {
                        quality_label: 'Cuidado profesional',
                        attention_text: 'Atención veterinaria',
                        stat_calidad: 'Profesional'
                    }
                },
                belleza: {
                    primary: '#d81b60',
                    primaryDark: '#880e4f',
                    primaryLight: '#f06292',
                    accent: '#f9a825',
                    icons: {
                        nav_icon: 'fas fa-spa',
                        stats_icon_1: 'fas fa-hand-sparkles',
                        stats_icon_2: 'fas fa-star',
                        stats_icon_3: 'fas fa-feather-alt'
                    },
                    descriptions: {
                        quality_label: 'Tratamientos premium',
                        attention_text: 'Atención personalizada',
                        stat_calidad: 'Premium'
                    }
                },
                educacion: {
                    primary: '#f57c00',
                    primaryDark: '#e65100',
                    primaryLight: '#ffb74d',
                    accent: '#00796b',
                    icons: {
                        nav_icon: 'fas fa-chalkboard-user',
                        stats_icon_1: 'fas fa-graduation-cap',
                        stats_icon_2: 'fas fa-star',
                        stats_icon_3: 'fas fa-brain'
                    },
                    descriptions: {
                        quality_label: 'Excelencia académica',
                        attention_text: 'Atención al alumno',
                        stat_calidad: 'Excelencia'
                    }
                },
                servicios_tecnicos: {
                    primary: '#607d8b',
                    primaryDark: '#37474f',
                    primaryLight: '#90a4ae',
                    accent: '#ff5722',
                    icons: {
                        nav_icon: 'fas fa-wrench',
                        stats_icon_1: 'fas fa-tools',
                        stats_icon_2: 'fas fa-star',
                        stats_icon_3: 'fas fa-car'
                    },
                    descriptions: {
                        quality_label: 'Servicio garantizado',
                        attention_text: 'Atención técnica',
                        stat_calidad: 'Garantía'
                    }
                },
                comercio: {
                    primary: '#ff6f00',
                    primaryDark: '#e65100',
                    primaryLight: '#ffb74d',
                    accent: '#c2185b',
                    icons: {
                        nav_icon: 'fas fa-store',
                        stats_icon_1: 'fas fa-shopping-cart',
                        stats_icon_2: 'fas fa-star',
                        stats_icon_3: 'fas fa-truck'
                    },
                    descriptions: {
                        quality_label: 'Atención al cliente',
                        attention_text: 'Atención comercial',
                        stat_calidad: 'Calidad'
                    }
                },
                fitness: {
                    primary: '#26a69a',
                    primaryDark: '#00897b',
                    primaryLight: '#80cbc4',
                    accent: '#ff7043',
                    icons: {
                        nav_icon: 'fas fa-dumbbell',
                        stats_icon_1: 'fas fa-heart',
                        stats_icon_2: 'fas fa-star',
                        stats_icon_3: 'fas fa-bicycle'
                    },
                    descriptions: {
                        quality_label: 'Entrenamiento profesional',
                        attention_text: 'Atención deportiva',
                        stat_calidad: 'Profesional'
                    }
                }
            };
            
            const selected = themes[industry] || themes.barberia;
            
            // Cargar config actual
            const config = await this.configModel.loadConfig();
            
            // Actualizar industria y tema
            config.industry = industry;
            config.theme = {
                primary: selected.primary,
                primaryDark: selected.primaryDark,
                primaryLight: selected.primaryLight,
                accent: selected.accent
            };
            config.industry_icons = selected.icons;
            
            // Actualizar también los stats con los nuevos valores por defecto de la industria
            config.stat_calidad_label = selected.descriptions.quality_label;
            config.stat_calidad = selected.descriptions.stat_calidad;
            
            // Si hay un icono específico para atención, actualizarlo
            if (selected.icons.stats_icon_1) {
                config.stat_atencion_icono = selected.icons.stats_icon_1;
            }
            if (selected.icons.stats_icon_3) {
                config.stat_calidad_icono = selected.icons.stats_icon_3;
            }
            
            // Guardar cambios
            await this.configModel.saveConfig(config);
            
            req.session.success = `Tema cambiado a ${industry.charAt(0).toUpperCase() + industry.slice(1)} correctamente`;
            return res.json({ success: true, redirect: '/admin/config' });
            
        } catch (error) {
            console.error('Error en updateIndustry:', error);
            return res.status(500).json({ success: false, error: error.message });
        }
    }
}

module.exports = ConfigController;