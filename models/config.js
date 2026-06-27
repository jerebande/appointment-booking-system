const fs = require('fs');
const path = require('path');

class ConfigModel {
    constructor() {
        this.configPath = path.join(__dirname, '../config/negocio-config.json');
    }

    async loadConfig() {
        try {
            if (fs.existsSync(this.configPath)) {
                const config = JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
                const result = this.ensureConfigStructure(config);
                
                // Asegurar que la ruta del logo sea correcta
                if (result.logo && typeof result.logo === 'string') {
                    if (!result.logo.startsWith('/uploads/') && !result.logo.startsWith('http')) {
                        result.logo = '/uploads/' + result.logo.replace(/^\/?uploads\//, '');
                    }
                }
                
                return result;
            }
        } catch(e) {
            console.error('Error loading config:', e);
        }
        return this.getDefaultConfig();
    }

    ensureConfigStructure(config) {
        // Convertir formato antiguo (horario: string) al nuevo (horarios: objeto) si es necesario
        if (config.horario && !config.horarios) {
            config.horarios = {};
            const dias = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
            dias.forEach(dia => {
                const horarioStr = config.horario[dia];
                if (horarioStr && horarioStr !== 'Cerrado') {
                    const partes = horarioStr.split(' - ');
                    if (partes.length === 2) {
                        config.horarios[dia] = {
                            abierto: true,
                            horarios: [{ desde: partes[0], hasta: partes[1] }]
                        };
                    } else {
                        config.horarios[dia] = { abierto: false, horarios: [] };
                    }
                } else {
                    config.horarios[dia] = { abierto: false, horarios: [] };
                }
            });
        }

        if (!config.horarios) {
            config.horarios = this.getDefaultConfig().horarios;
        }

        const dias = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
        dias.forEach(dia => {
            if (!config.horarios[dia]) {
                config.horarios[dia] = { abierto: false, horarios: [] };
            }
            if (config.horarios[dia].abierto === undefined) {
                config.horarios[dia].abierto = false;
            }
            if (!config.horarios[dia].horarios) {
                config.horarios[dia].horarios = [];
            }
        });

        if (!config.intervalo_minutos) config.intervalo_minutos = 30;
        if (!config.dias_disponibles) {
            config.dias_disponibles = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
        }
        if (!Array.isArray(config.feriados)) {
            config.feriados = [];
        }
        if (!config.nombre)        config.nombre        = 'Barbería';
        if (!config.direccion)     config.direccion     = 'Av. Principal 123';
        if (!config.telefono)      config.telefono      = '123-456-789';
        if (!config.whatsappNumber) config.whatsappNumber = '';
        if (!config.logo)          config.logo          = null;
        if (!config.logo_size)     config.logo_size     = 42;
        
        // NUEVO: Industria y tema
        if (!config.industry) config.industry = 'barberia';
        if (!config.theme) config.theme = this.getDefaultConfig().theme;
        if (!config.industry_icons) config.industry_icons = this.getDefaultConfig().industry_icons;
        
        // Stats por defecto
        if (!config.stat_calificacion)  config.stat_calificacion = '4.9';
        if (!config.stat_calidad)       config.stat_calidad = 'Pro';
        if (!config.stat_calidad_label) config.stat_calidad_label = 'Calidad garantizada';
        
        // Iconos por defecto
        if (!config.stat_atencion_icono)       config.stat_atencion_icono = 'fas fa-cut';
        if (!config.stat_calificacion_icono)   config.stat_calificacion_icono = 'fas fa-star';
        if (!config.stat_calidad_icono)        config.stat_calidad_icono = 'fas fa-shield-alt';

        return config;
    }

    getDefaultConfig() {
        return {
            nombre: 'Barbería',
            direccion: 'Av. Principal 123',
            telefono: '123-456-789',
            whatsappNumber: '',
            logo: null,
            logo_size: 42,
            horarios: {
                lunes:     { abierto: true,  horarios: [{ desde: '09:00', hasta: '20:00' }] },
                martes:    { abierto: true,  horarios: [{ desde: '09:00', hasta: '20:00' }] },
                miercoles: { abierto: true,  horarios: [{ desde: '09:00', hasta: '20:00' }] },
                jueves:    { abierto: true,  horarios: [{ desde: '09:00', hasta: '20:00' }] },
                viernes:   { abierto: true,  horarios: [{ desde: '09:00', hasta: '20:00' }] },
                sabado:    { abierto: true,  horarios: [{ desde: '09:00', hasta: '20:00' }] },
                domingo:   { abierto: false, horarios: [] }
            },
            intervalo_minutos: 30,
            dias_disponibles: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'],
            feriados: [],
            // NUEVO: Industria y tema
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
            },
            stat_calificacion: '4.9',
            stat_calidad: 'Pro',
            stat_calidad_label: 'Calidad garantizada',
            stat_atencion_icono: 'fas fa-cut',
            stat_calificacion_icono: 'fas fa-star',
            stat_calidad_icono: 'fas fa-shield-alt'
        };
    }

    async saveConfig(config) {
        try {
            const dias = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];

            const horarioViejo = {};
            dias.forEach(dia => {
                const diaConfig = config.horarios && config.horarios[dia];
                if (diaConfig && diaConfig.abierto && diaConfig.horarios && diaConfig.horarios.length > 0) {
                    const rango = diaConfig.horarios[0];
                    horarioViejo[dia] = `${rango.desde} - ${rango.hasta}`;
                } else {
                    horarioViejo[dia] = 'Cerrado';
                }
            });

            const configToSave = {
                nombre:            config.nombre            || 'Barbería',
                direccion:         config.direccion         || 'Av. Principal 123',
                telefono:          config.telefono          || '123-456-789',
                email:             config.email             || 'barberia@example.com',
                whatsappNumber:    config.whatsappNumber    || '',
                logo:              config.logo              || null,
                logo_size:         config.logo_size         || 42,
                intervalo_minutos: config.intervalo_minutos || 30,
                dias_disponibles:  config.dias_disponibles  || dias.filter(d => d !== 'domingo'),
                feriados:          Array.isArray(config.feriados) ? config.feriados : [],
                horarios:          config.horarios,
                horario:           horarioViejo,
                // NUEVO: Guardar industria y tema
                industry:          config.industry          || 'barberia',
                theme:             config.theme             || this.getDefaultConfig().theme,
                industry_icons:    config.industry_icons    || this.getDefaultConfig().industry_icons,
                stat_calificacion:  config.stat_calificacion  || '4.9',
                stat_calidad:       config.stat_calidad       || 'Pro',
                stat_calidad_label: config.stat_calidad_label || 'Calidad garantizada',
                stat_atencion_icono: config.stat_atencion_icono || 'fas fa-cut',
                stat_calificacion_icono: config.stat_calificacion_icono || 'fas fa-star',
                stat_calidad_icono: config.stat_calidad_icono || 'fas fa-shield-alt'
            };

            const dir = path.dirname(this.configPath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(this.configPath, JSON.stringify(configToSave, null, 2), 'utf8');
            return true;
        } catch(e) {
            console.error('Error saving config:', e);
            return false;
        }
    }

    async updateConfig(configData) {
        const config = await this.loadConfig();
        if (configData.nombre)            config.nombre            = configData.nombre;
        if (configData.direccion)         config.direccion         = configData.direccion;
        if (configData.telefono)          config.telefono          = configData.telefono;
        if (configData.whatsappNumber !== undefined) config.whatsappNumber = configData.whatsappNumber;
        if (configData.intervalo_minutos) config.intervalo_minutos = parseInt(configData.intervalo_minutos);
        await this.saveConfig(config);
        return config;
    }

    async updateHorarios(horarios, feriados = null) {
        const config = await this.loadConfig();
        config.horarios = horarios;

        config.dias_disponibles = Object.entries(horarios)
            .filter(([, v]) => v.abierto)
            .map(([dia]) => dia);

        if (feriados !== null) {
            config.feriados = this.normalizarFeriados(feriados);
        }

        await this.saveConfig(config);
        return config;
    }

    async updateIntervalo(intervalo_minutos) {
        const config = await this.loadConfig();
        config.intervalo_minutos = intervalo_minutos;
        await this.saveConfig(config);
        return config;
    }

    normalizarFeriados(feriados) {
        if (Array.isArray(feriados)) {
            return feriados
                .map(item => (typeof item === 'string' ? item.trim() : ''))
                .filter(Boolean)
                .map(item => this.normalizarFecha(item))
                .filter(Boolean);
        }

        if (typeof feriados === 'string') {
            return feriados
                .split(/\r?\n/)
                .map(item => item.trim())
                .filter(Boolean)
                .map(item => this.normalizarFecha(item))
                .filter(Boolean);
        }

        return [];
    }

    normalizarFecha(fecha) {
        if (!fecha) return null;

        if (fecha instanceof Date) {
            return this.formatearFecha(fecha);
        }

        if (typeof fecha === 'string') {
            const valor = fecha.trim();
            if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
                return valor;
            }

            const fechaObj = new Date(valor);
            if (!isNaN(fechaObj.getTime())) {
                return this.formatearFecha(fechaObj);
            }
        }

        return null;
    }

    formatearFecha(fecha) {
        const anio = fecha.getFullYear();
        const mes = String(fecha.getMonth() + 1).padStart(2, '0');
        const dia = String(fecha.getDate()).padStart(2, '0');
        return `${anio}-${mes}-${dia}`;
    }

    esFeriadoEnConfig(config, fecha) {
        if (!config || !Array.isArray(config.feriados)) return false;
        const fechaNormalizada = this.normalizarFecha(fecha);
        if (!fechaNormalizada) return false;
        return config.feriados.some(item => this.normalizarFecha(item) === fechaNormalizada);
    }

    async esFeriado(fecha) {
        const config = await this.loadConfig();
        return this.esFeriadoEnConfig(config, fecha);
    }

    async getHorariosPorDia(dia, fecha = null) {
        const config = await this.loadConfig();
        const diaLower = dia.toLowerCase();
        const diaConfig = config.horarios[diaLower];

        if (fecha && this.esFeriadoEnConfig(config, fecha)) {
            return [];
        }

        if (!diaConfig || !diaConfig.abierto || !diaConfig.horarios || diaConfig.horarios.length === 0) {
            return [];
        }

        return this.generarHorariosPorRangos(diaConfig.horarios, config.intervalo_minutos);
    }

    generarHorariosPorRangos(rangos, intervalo) {
        const horarios = [];
        if (!rangos || rangos.length === 0) return [];

        rangos.forEach(rango => {
            if (rango.desde && rango.hasta) {
                horarios.push(...this.generarHorariosEntre(rango.desde, rango.hasta, intervalo));
            }
        });

        return [...new Set(horarios)].sort();
    }

    generarHorariosEntre(desde, hasta, intervalo) {
        const horarios = [];
        let current = this.timeToMinutes(desde);
        const end = this.timeToMinutes(hasta);

        while (current < end) {
            horarios.push(this.minutesToTime(current));
            current += intervalo;
        }

        return horarios;
    }

    timeToMinutes(time) {
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
    }

    minutesToTime(minutes) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    }

    async estaAbierto(fecha, hora) {
        const fechaObj = new Date(fecha);
        const diasSemana = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
        const diaSemana = diasSemana[fechaObj.getDay()];

        const config = await this.loadConfig();
        if (this.esFeriadoEnConfig(config, fecha)) {
            return false;
        }

        const diaConfig = config.horarios[diaSemana];

        if (!diaConfig || !diaConfig.abierto || !diaConfig.horarios || diaConfig.horarios.length === 0) {
            return false;
        }

        const horaMinutes = this.timeToMinutes(hora);

        for (const rango of diaConfig.horarios) {
            if (!rango.desde || !rango.hasta) continue;
            const desdeMinutes = this.timeToMinutes(rango.desde);
            const hastaMinutes = this.timeToMinutes(rango.hasta);
            if (horaMinutes >= desdeMinutes && horaMinutes < hastaMinutes) {
                return true;
            }
        }

        return false;
    }
}

module.exports = ConfigModel;