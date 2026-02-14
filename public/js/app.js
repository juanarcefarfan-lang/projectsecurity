// --- API helpers ---
async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error en la solicitud');
  return data;
}

function toast(msg, type = '') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// --- Navigation ---
document.querySelectorAll('.nav button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(btn.dataset.section).classList.add('active');
    loadSection(btn.dataset.section);
  });
});

function loadSection(section) {
  switch (section) {
    case 'dashboard': loadDashboard(); break;
    case 'orders': loadOrders(); break;
    case 'clients': loadClients(); break;
    case 'equipment': loadEquipment(); break;
    case 'technicians': loadTechnicians(); break;
  }
}

// --- Modal ---
function openModal(html) {
  document.getElementById('modal-content').innerHTML = html;
  document.getElementById('modal-overlay').classList.add('active');
}
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
}

// --- DASHBOARD ---
async function loadDashboard() {
  try {
    const stats = await api('/api/orders/stats');
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><div class="stat-value">${stats.total}</div><div class="stat-label">Total Órdenes</div></div>
      <div class="stat-card"><div class="stat-value">${stats.pending}</div><div class="stat-label">Pendientes</div></div>
      <div class="stat-card en-progreso"><div class="stat-value">${stats.in_progress}</div><div class="stat-label">En Progreso</div></div>
      <div class="stat-card completado"><div class="stat-value">${stats.completed}</div><div class="stat-label">Completados</div></div>
      <div class="stat-card preventivo"><div class="stat-value">${stats.preventive}</div><div class="stat-label">Preventivos</div></div>
      <div class="stat-card correctivo"><div class="stat-value">${stats.corrective}</div><div class="stat-label">Correctivos</div></div>
    `;
    const orders = await api('/api/orders');
    document.getElementById('recent-orders').innerHTML = orders.slice(0, 10).map(o => `
      <tr>
        <td><strong>${esc(o.order_number)}</strong></td>
        <td>${esc(o.client_name)}</td>
        <td>${esc(o.equipment_type)} ${esc(o.equipment_brand || '')}</td>
        <td><span class="badge badge-${o.type}">${o.type}</span></td>
        <td><span class="badge badge-${o.priority}">${o.priority}</span></td>
        <td><span class="badge badge-${o.status}">${formatStatus(o.status)}</span></td>
        <td>${esc(o.technician_name)}</td>
        <td>${o.scheduled_date || '-'}</td>
      </tr>
    `).join('');
  } catch (e) { toast(e.message, 'error'); }
}

// --- ORDERS ---
async function loadOrders() {
  try {
    const type = document.getElementById('filter-type').value;
    const status = document.getElementById('filter-status').value;
    let url = '/api/orders?';
    if (type) url += `type=${type}&`;
    if (status) url += `status=${status}&`;
    const orders = await api(url);
    document.getElementById('orders-table').innerHTML = orders.map(o => `
      <tr>
        <td><strong>${esc(o.order_number)}</strong></td>
        <td>${esc(o.client_name)}</td>
        <td>${esc(o.equipment_type)} ${esc(o.equipment_brand || '')}</td>
        <td><span class="badge badge-${o.type}">${o.type}</span></td>
        <td><span class="badge badge-${o.priority}">${o.priority}</span></td>
        <td><span class="badge badge-${o.status}">${formatStatus(o.status)}</span></td>
        <td>${esc(o.technician_name)}</td>
        <td>${o.scheduled_date || '-'}</td>
        <td>
          <button class="btn btn-sm btn-primary" onclick="viewOrder(${o.id})">Ver</button>
          <button class="btn btn-sm btn-accent" onclick="editOrderStatus(${o.id})">Actualizar</button>
          <button class="btn btn-sm btn-danger" onclick="deleteOrder(${o.id})">Eliminar</button>
        </td>
      </tr>
    `).join('');
  } catch (e) { toast(e.message, 'error'); }
}

async function showOrderForm() {
  const [clients, technicians] = await Promise.all([api('/api/clients'), api('/api/technicians')]);
  openModal(`
    <h3>Nueva Orden de Mantenimiento</h3>
    <form onsubmit="createOrder(event)" class="form-grid">
      <div class="form-group">
        <label>Cliente</label>
        <select id="ord-client" required onchange="loadClientEquipment(this.value)">
          <option value="">Seleccionar...</option>
          ${clients.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Equipo</label>
        <select id="ord-equipment" required>
          <option value="">Seleccione un cliente primero</option>
        </select>
      </div>
      <div class="form-group">
        <label>Técnico</label>
        <select id="ord-technician" required>
          <option value="">Seleccionar...</option>
          ${technicians.map(t => `<option value="${t.id}">${esc(t.name)} - ${esc(t.specialty || '')}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Tipo</label>
        <select id="ord-type" required>
          <option value="preventivo">Preventivo</option>
          <option value="correctivo">Correctivo</option>
        </select>
      </div>
      <div class="form-group">
        <label>Prioridad</label>
        <select id="ord-priority">
          <option value="baja">Baja</option>
          <option value="normal" selected>Normal</option>
          <option value="alta">Alta</option>
          <option value="urgente">Urgente</option>
        </select>
      </div>
      <div class="form-group">
        <label>Fecha Programada</label>
        <input type="date" id="ord-date">
      </div>
      <div class="form-group full">
        <label>Descripción del trabajo</label>
        <textarea id="ord-description" required placeholder="Describa el mantenimiento a realizar..."></textarea>
      </div>
      <div class="form-group full btn-group">
        <button type="submit" class="btn btn-primary">Crear Orden</button>
        <button type="button" class="btn btn-danger" onclick="closeModal()">Cancelar</button>
      </div>
    </form>
  `);
}

async function loadClientEquipment(clientId) {
  if (!clientId) return;
  const equipment = await api(`/api/equipment?client_id=${clientId}`);
  document.getElementById('ord-equipment').innerHTML =
    `<option value="">Seleccionar...</option>` +
    equipment.map(e => `<option value="${e.id}">${esc(e.type)} - ${esc(e.brand || '')} ${esc(e.model || '')} (${esc(e.serial_number || 'S/N')})</option>`).join('');
}

async function createOrder(e) {
  e.preventDefault();
  try {
    await api('/api/orders', { method: 'POST', body: {
      client_id: document.getElementById('ord-client').value,
      equipment_id: document.getElementById('ord-equipment').value,
      technician_id: document.getElementById('ord-technician').value,
      type: document.getElementById('ord-type').value,
      priority: document.getElementById('ord-priority').value,
      scheduled_date: document.getElementById('ord-date').value || null,
      description: document.getElementById('ord-description').value,
    }});
    closeModal();
    toast('Orden creada exitosamente', 'success');
    loadOrders();
  } catch (e) { toast(e.message, 'error'); }
}

async function viewOrder(id) {
  const o = await api(`/api/orders/${id}`);
  openModal(`
    <h3>Orden ${esc(o.order_number)}</h3>
    <div class="form-grid">
      <div class="form-group"><label>Cliente</label><p>${esc(o.client_name)}</p></div>
      <div class="form-group"><label>Dirección</label><p>${esc(o.client_address || '-')}</p></div>
      <div class="form-group"><label>Equipo</label><p>${esc(o.equipment_type)} ${esc(o.equipment_brand || '')} ${esc(o.equipment_model || '')}</p></div>
      <div class="form-group"><label>N° Serie</label><p>${esc(o.serial_number || '-')}</p></div>
      <div class="form-group"><label>Ubicación Equipo</label><p>${esc(o.equipment_location || '-')}</p></div>
      <div class="form-group"><label>Técnico</label><p>${esc(o.technician_name)} - ${esc(o.technician_phone || '')}</p></div>
      <div class="form-group"><label>Tipo</label><p><span class="badge badge-${o.type}">${o.type}</span></p></div>
      <div class="form-group"><label>Prioridad</label><p><span class="badge badge-${o.priority}">${o.priority}</span></p></div>
      <div class="form-group"><label>Estado</label><p><span class="badge badge-${o.status}">${formatStatus(o.status)}</span></p></div>
      <div class="form-group"><label>Programado</label><p>${o.scheduled_date || '-'}</p></div>
      <div class="form-group full"><label>Descripción</label><p>${esc(o.description)}</p></div>
      <div class="form-group full"><label>Diagnóstico</label><p>${esc(o.diagnosis || '-')}</p></div>
      <div class="form-group full"><label>Trabajo Realizado</label><p>${esc(o.work_done || '-')}</p></div>
      <div class="form-group full"><label>Partes Utilizadas</label><p>${esc(o.parts_used || '-')}</p></div>
      <div class="form-group full"><label>Observaciones</label><p>${esc(o.observations || '-')}</p></div>
      ${o.completed_date ? `<div class="form-group"><label>Fecha Completado</label><p>${o.completed_date}</p></div>` : ''}
    </div>
  `);
}

async function editOrderStatus(id) {
  const o = await api(`/api/orders/${id}`);
  openModal(`
    <h3>Actualizar Orden ${esc(o.order_number)}</h3>
    <form onsubmit="updateOrder(event, ${id})" class="form-grid">
      <div class="form-group">
        <label>Estado</label>
        <select id="upd-status">
          <option value="pendiente" ${o.status === 'pendiente' ? 'selected' : ''}>Pendiente</option>
          <option value="en_progreso" ${o.status === 'en_progreso' ? 'selected' : ''}>En Progreso</option>
          <option value="completado" ${o.status === 'completado' ? 'selected' : ''}>Completado</option>
          <option value="cancelado" ${o.status === 'cancelado' ? 'selected' : ''}>Cancelado</option>
        </select>
      </div>
      <div class="form-group full">
        <label>Diagnóstico</label>
        <textarea id="upd-diagnosis" placeholder="Diagnóstico del equipo...">${esc(o.diagnosis || '')}</textarea>
      </div>
      <div class="form-group full">
        <label>Trabajo Realizado</label>
        <textarea id="upd-work" placeholder="Describa el trabajo realizado...">${esc(o.work_done || '')}</textarea>
      </div>
      <div class="form-group full">
        <label>Partes Utilizadas</label>
        <textarea id="upd-parts" placeholder="Liste las partes/materiales utilizados...">${esc(o.parts_used || '')}</textarea>
      </div>
      <div class="form-group full">
        <label>Observaciones</label>
        <textarea id="upd-obs" placeholder="Observaciones adicionales...">${esc(o.observations || '')}</textarea>
      </div>
      <div class="form-group full btn-group">
        <button type="submit" class="btn btn-primary">Guardar Cambios</button>
        <button type="button" class="btn btn-danger" onclick="closeModal()">Cancelar</button>
      </div>
    </form>
  `);
}

async function updateOrder(e, id) {
  e.preventDefault();
  try {
    await api(`/api/orders/${id}`, { method: 'PUT', body: {
      status: document.getElementById('upd-status').value,
      diagnosis: document.getElementById('upd-diagnosis').value,
      work_done: document.getElementById('upd-work').value,
      parts_used: document.getElementById('upd-parts').value,
      observations: document.getElementById('upd-obs').value,
    }});
    closeModal();
    toast('Orden actualizada', 'success');
    loadOrders();
  } catch (e) { toast(e.message, 'error'); }
}

async function deleteOrder(id) {
  if (!confirm('¿Eliminar esta orden?')) return;
  try {
    await api(`/api/orders/${id}`, { method: 'DELETE' });
    toast('Orden eliminada', 'success');
    loadOrders();
  } catch (e) { toast(e.message, 'error'); }
}

// --- CLIENTS ---
async function loadClients() {
  try {
    const clients = await api('/api/clients');
    document.getElementById('clients-table').innerHTML = clients.map(c => `
      <tr>
        <td><strong>${esc(c.name)}</strong></td>
        <td>${esc(c.address || '-')}</td>
        <td>${esc(c.phone || '-')}</td>
        <td>${esc(c.contact_person || '-')}</td>
        <td>
          <button class="btn btn-sm btn-accent" onclick="editClient(${c.id}, '${escAttr(c.name)}', '${escAttr(c.address || '')}', '${escAttr(c.phone || '')}', '${escAttr(c.contact_person || '')}')">Editar</button>
          <button class="btn btn-sm btn-danger" onclick="deleteClient(${c.id})">Eliminar</button>
        </td>
      </tr>
    `).join('');
  } catch (e) { toast(e.message, 'error'); }
}

function showClientForm(id, name, address, phone, contact) {
  const isEdit = !!id;
  openModal(`
    <h3>${isEdit ? 'Editar' : 'Nuevo'} Cliente</h3>
    <form onsubmit="${isEdit ? `updateClient(event, ${id})` : 'createClient(event)'}" class="form-grid">
      <div class="form-group"><label>Nombre</label><input id="cli-name" required value="${esc(name || '')}"></div>
      <div class="form-group"><label>Dirección</label><input id="cli-address" value="${esc(address || '')}"></div>
      <div class="form-group"><label>Teléfono</label><input id="cli-phone" value="${esc(phone || '')}"></div>
      <div class="form-group"><label>Persona de Contacto</label><input id="cli-contact" value="${esc(contact || '')}"></div>
      <div class="form-group full btn-group">
        <button type="submit" class="btn btn-primary">${isEdit ? 'Guardar' : 'Crear'}</button>
        <button type="button" class="btn btn-danger" onclick="closeModal()">Cancelar</button>
      </div>
    </form>
  `);
}

function editClient(id, name, address, phone, contact) { showClientForm(id, name, address, phone, contact); }

async function createClient(e) {
  e.preventDefault();
  try {
    await api('/api/clients', { method: 'POST', body: {
      name: document.getElementById('cli-name').value,
      address: document.getElementById('cli-address').value,
      phone: document.getElementById('cli-phone').value,
      contact_person: document.getElementById('cli-contact').value,
    }});
    closeModal(); toast('Cliente creado', 'success'); loadClients();
  } catch (e) { toast(e.message, 'error'); }
}

async function updateClient(e, id) {
  e.preventDefault();
  try {
    await api(`/api/clients/${id}`, { method: 'PUT', body: {
      name: document.getElementById('cli-name').value,
      address: document.getElementById('cli-address').value,
      phone: document.getElementById('cli-phone').value,
      contact_person: document.getElementById('cli-contact').value,
    }});
    closeModal(); toast('Cliente actualizado', 'success'); loadClients();
  } catch (e) { toast(e.message, 'error'); }
}

async function deleteClient(id) {
  if (!confirm('¿Eliminar este cliente?')) return;
  try {
    await api(`/api/clients/${id}`, { method: 'DELETE' });
    toast('Cliente eliminado', 'success'); loadClients();
  } catch (e) { toast(e.message, 'error'); }
}

// --- EQUIPMENT ---
async function loadEquipment() {
  try {
    const clientId = document.getElementById('filter-equipment-client').value;
    let url = '/api/equipment';
    if (clientId) url += `?client_id=${clientId}`;
    const equipment = await api(url);
    document.getElementById('equipment-table').innerHTML = equipment.map(e => `
      <tr>
        <td><strong>${esc(e.type)}</strong></td>
        <td>${esc(e.brand || '-')}</td>
        <td>${esc(e.model || '-')}</td>
        <td>${esc(e.serial_number || '-')}</td>
        <td>${esc(e.client_name)}</td>
        <td>${esc(e.location || '-')}</td>
        <td><span class="badge badge-${e.status === 'active' ? 'completado' : 'cancelado'}">${e.status === 'active' ? 'Activo' : 'Inactivo'}</span></td>
        <td>
          <button class="btn btn-sm btn-danger" onclick="deleteEquipment(${e.id})">Eliminar</button>
        </td>
      </tr>
    `).join('');

    // Load client filter
    const clients = await api('/api/clients');
    const select = document.getElementById('filter-equipment-client');
    const current = select.value;
    select.innerHTML = '<option value="">Todos los clientes</option>' +
      clients.map(c => `<option value="${c.id}" ${String(c.id) === current ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  } catch (e) { toast(e.message, 'error'); }
}

async function showEquipmentForm() {
  const clients = await api('/api/clients');
  openModal(`
    <h3>Nuevo Equipo</h3>
    <form onsubmit="createEquipment(event)" class="form-grid">
      <div class="form-group">
        <label>Cliente</label>
        <select id="eq-client" required>
          <option value="">Seleccionar...</option>
          ${clients.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Tipo de Equipo</label>
        <select id="eq-type" required>
          <option value="Cámara IP">Cámara IP</option>
          <option value="Cámara Analógica">Cámara Analógica</option>
          <option value="DVR">DVR</option>
          <option value="NVR">NVR</option>
          <option value="Control de Acceso">Control de Acceso</option>
          <option value="Panel de Alarma">Panel de Alarma</option>
          <option value="Sensor de Movimiento">Sensor de Movimiento</option>
          <option value="Cerco Eléctrico">Cerco Eléctrico</option>
          <option value="Videoportero">Videoportero</option>
          <option value="Switch PoE">Switch PoE</option>
          <option value="UPS">UPS</option>
          <option value="Otro">Otro</option>
        </select>
      </div>
      <div class="form-group"><label>Marca</label><input id="eq-brand" placeholder="Ej: Hikvision, Dahua, ZKTeco"></div>
      <div class="form-group"><label>Modelo</label><input id="eq-model"></div>
      <div class="form-group"><label>N° Serie</label><input id="eq-serial"></div>
      <div class="form-group"><label>Ubicación</label><input id="eq-location" placeholder="Ej: Entrada principal"></div>
      <div class="form-group"><label>Fecha Instalación</label><input type="date" id="eq-date"></div>
      <div class="form-group full btn-group">
        <button type="submit" class="btn btn-primary">Crear Equipo</button>
        <button type="button" class="btn btn-danger" onclick="closeModal()">Cancelar</button>
      </div>
    </form>
  `);
}

async function createEquipment(e) {
  e.preventDefault();
  try {
    await api('/api/equipment', { method: 'POST', body: {
      client_id: document.getElementById('eq-client').value,
      type: document.getElementById('eq-type').value,
      brand: document.getElementById('eq-brand').value,
      model: document.getElementById('eq-model').value,
      serial_number: document.getElementById('eq-serial').value,
      location: document.getElementById('eq-location').value,
      install_date: document.getElementById('eq-date').value || null,
    }});
    closeModal(); toast('Equipo creado', 'success'); loadEquipment();
  } catch (e) { toast(e.message, 'error'); }
}

async function deleteEquipment(id) {
  if (!confirm('¿Eliminar este equipo?')) return;
  try {
    await api(`/api/equipment/${id}`, { method: 'DELETE' });
    toast('Equipo eliminado', 'success'); loadEquipment();
  } catch (e) { toast(e.message, 'error'); }
}

// --- TECHNICIANS ---
async function loadTechnicians() {
  try {
    const techs = await api('/api/technicians');
    document.getElementById('technicians-table').innerHTML = techs.map(t => `
      <tr>
        <td><strong>${esc(t.name)}</strong></td>
        <td>${esc(t.email)}</td>
        <td>${esc(t.phone || '-')}</td>
        <td>${esc(t.specialty || '-')}</td>
        <td>
          <button class="btn btn-sm btn-accent" onclick="editTechnician(${t.id}, '${escAttr(t.name)}', '${escAttr(t.email)}', '${escAttr(t.phone || '')}', '${escAttr(t.specialty || '')}')">Editar</button>
          <button class="btn btn-sm btn-danger" onclick="deleteTechnician(${t.id})">Eliminar</button>
        </td>
      </tr>
    `).join('');
  } catch (e) { toast(e.message, 'error'); }
}

function showTechnicianForm(id, name, email, phone, specialty) {
  const isEdit = !!id;
  openModal(`
    <h3>${isEdit ? 'Editar' : 'Nuevo'} Técnico</h3>
    <form onsubmit="${isEdit ? `updateTechnician(event, ${id})` : 'createTechnician(event)'}" class="form-grid">
      <div class="form-group"><label>Nombre</label><input id="tech-name" required value="${esc(name || '')}"></div>
      <div class="form-group"><label>Email</label><input id="tech-email" type="email" required value="${esc(email || '')}"></div>
      <div class="form-group"><label>Teléfono</label><input id="tech-phone" value="${esc(phone || '')}"></div>
      <div class="form-group">
        <label>Especialidad</label>
        <select id="tech-specialty">
          <option value="">Seleccionar...</option>
          <option value="CCTV" ${specialty === 'CCTV' ? 'selected' : ''}>CCTV</option>
          <option value="Control de Acceso" ${specialty === 'Control de Acceso' ? 'selected' : ''}>Control de Acceso</option>
          <option value="Alarmas" ${specialty === 'Alarmas' ? 'selected' : ''}>Alarmas</option>
          <option value="Cerco Eléctrico" ${specialty === 'Cerco Eléctrico' ? 'selected' : ''}>Cerco Eléctrico</option>
          <option value="Redes" ${specialty === 'Redes' ? 'selected' : ''}>Redes</option>
          <option value="General" ${specialty === 'General' ? 'selected' : ''}>General</option>
        </select>
      </div>
      <div class="form-group full btn-group">
        <button type="submit" class="btn btn-primary">${isEdit ? 'Guardar' : 'Crear'}</button>
        <button type="button" class="btn btn-danger" onclick="closeModal()">Cancelar</button>
      </div>
    </form>
  `);
}

function editTechnician(id, name, email, phone, specialty) { showTechnicianForm(id, name, email, phone, specialty); }

async function createTechnician(e) {
  e.preventDefault();
  try {
    await api('/api/technicians', { method: 'POST', body: {
      name: document.getElementById('tech-name').value,
      email: document.getElementById('tech-email').value,
      phone: document.getElementById('tech-phone').value,
      specialty: document.getElementById('tech-specialty').value,
    }});
    closeModal(); toast('Técnico creado', 'success'); loadTechnicians();
  } catch (e) { toast(e.message, 'error'); }
}

async function updateTechnician(e, id) {
  e.preventDefault();
  try {
    await api(`/api/technicians/${id}`, { method: 'PUT', body: {
      name: document.getElementById('tech-name').value,
      email: document.getElementById('tech-email').value,
      phone: document.getElementById('tech-phone').value,
      specialty: document.getElementById('tech-specialty').value,
    }});
    closeModal(); toast('Técnico actualizado', 'success'); loadTechnicians();
  } catch (e) { toast(e.message, 'error'); }
}

async function deleteTechnician(id) {
  if (!confirm('¿Eliminar este técnico?')) return;
  try {
    await api(`/api/technicians/${id}`, { method: 'DELETE' });
    toast('Técnico eliminado', 'success'); loadTechnicians();
  } catch (e) { toast(e.message, 'error'); }
}

// --- Helpers ---
function esc(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function escAttr(str) {
  return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function formatStatus(s) {
  const map = { pendiente: 'Pendiente', en_progreso: 'En Progreso', completado: 'Completado', cancelado: 'Cancelado' };
  return map[s] || s;
}

// Init
loadDashboard();
