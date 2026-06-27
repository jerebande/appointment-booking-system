const test = require('node:test');
const assert = require('node:assert/strict');
const ConfigModel = require('../models/config');

test('detecta correctamente los feriados configurados', async () => {
  const model = new ConfigModel();
  const horariosBase = {
    lunes: { abierto: true, horarios: [{ desde: '09:00', hasta: '20:00' }] },
    martes: { abierto: true, horarios: [{ desde: '09:00', hasta: '20:00' }] },
    miercoles: { abierto: true, horarios: [{ desde: '09:00', hasta: '20:00' }] },
    jueves: { abierto: true, horarios: [{ desde: '09:00', hasta: '20:00' }] },
    viernes: { abierto: true, horarios: [{ desde: '09:00', hasta: '20:00' }] },
    sabado: { abierto: true, horarios: [{ desde: '09:00', hasta: '20:00' }] },
    domingo: { abierto: false, horarios: [] }
  };

  await model.updateHorarios(horariosBase, ['2026-12-25', '2026-01-01']);

  assert.equal(await model.esFeriado('2026-12-25'), true);
  assert.equal(await model.esFeriado('2026-12-24'), false);
  assert.equal(await model.esFeriado(new Date('2026-01-01T00:00:00')), true);
});
