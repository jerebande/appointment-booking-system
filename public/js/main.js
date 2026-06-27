// Función para filtrar turnos por fecha
function filtrarTurnos() {
    const fecha = document.getElementById('fechaFiltro').value;
    if (!fecha) return;
    
    fetch(`/admin/turnos/fecha?fecha=${fecha}`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                actualizarTablaTurnos(data.turnos);
            }
        })
        .catch(error => console.error('Error:', error));
}

function actualizarTablaTurnos(turnos) {
    const tbody = document.getElementById('turnosTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    turnos.forEach(turno => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${turno.hora}</td>
            <td>${turno.nombre_cliente}</td>
            <td>${turno.usuario_nombre || '-'}</td>
            <td>
                <select class="estado-select" data-id="${turno.id}" data-estado="${turno.estado}">
                    <option value="pendiente" ${turno.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                    <option value="atendido" ${turno.estado === 'atendido' ? 'selected' : ''}>Atendido</option>
                    <option value="cancelado" ${turno.estado === 'cancelado' ? 'selected' : ''}>Cancelado</option>
                </select>
            </td>
            <td>
                <button class="btn btn-sm btn-success" onclick="enviarWhatsApp(${turno.id})">
                    <i class="fab fa-whatsapp"></i> WhatsApp
                </button>
            </td>
        `;
    });
    
    // Agregar event listeners a los selects
    document.querySelectorAll('.estado-select').forEach(select => {
        select.addEventListener('change', function() {
            actualizarEstado(this.dataset.id, this.value);
        });
    });
}

function actualizarEstado(id, estado) {
    fetch('/admin/turnos/estado/ajax', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ id, estado })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            mostrarMensaje('Estado actualizado correctamente', 'success');
        } else {
            mostrarMensaje('Error al actualizar el estado', 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        mostrarMensaje('Error al actualizar el estado', 'error');
    });
}

function enviarWhatsApp(id) {
    window.open(`/turnos/whatsapp/${id}`, '_blank');
}

function mostrarMensaje(mensaje, tipo) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${tipo}`;
    alertDiv.textContent = mensaje;
    
    const container = document.querySelector('.container');
    container.insertBefore(alertDiv, container.firstChild);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}

// Validación de fecha (no permitir fechas pasadas)
document.addEventListener('DOMContentLoaded', function() {
    const fechaInput = document.getElementById('fecha');
    if (fechaInput) {
        const hoy = new Date().toISOString().split('T')[0];
        fechaInput.min = hoy;
    }
});