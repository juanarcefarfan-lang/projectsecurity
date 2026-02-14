const express = require('express');
const { getDb } = require('../db/connection');

const router = express.Router();

function generateOrderNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `OT-${y}${m}${d}-${rand}`;
}

router.get('/', (req, res) => {
  const db = getDb();
  try {
    const { status, type, technician_id } = req.query;
    let sql = `
      SELECT mo.*,
        c.name as client_name,
        t.name as technician_name,
        e.type as equipment_type, e.brand as equipment_brand, e.model as equipment_model
      FROM maintenance_orders mo
      JOIN clients c ON mo.client_id = c.id
      JOIN technicians t ON mo.technician_id = t.id
      JOIN equipment e ON mo.equipment_id = e.id
    `;
    const conditions = [];
    const params = [];

    if (status) { conditions.push('mo.status = ?'); params.push(status); }
    if (type) { conditions.push('mo.type = ?'); params.push(type); }
    if (technician_id) { conditions.push('mo.technician_id = ?'); params.push(technician_id); }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY mo.created_at DESC';

    const orders = db.prepare(sql).all(...params);
    res.json(orders);
  } finally {
    db.close();
  }
});

router.get('/stats', (req, res) => {
  const db = getDb();
  try {
    const stats = {
      total: db.prepare('SELECT COUNT(*) as count FROM maintenance_orders').get().count,
      pending: db.prepare("SELECT COUNT(*) as count FROM maintenance_orders WHERE status = 'pendiente'").get().count,
      in_progress: db.prepare("SELECT COUNT(*) as count FROM maintenance_orders WHERE status = 'en_progreso'").get().count,
      completed: db.prepare("SELECT COUNT(*) as count FROM maintenance_orders WHERE status = 'completado'").get().count,
      preventive: db.prepare("SELECT COUNT(*) as count FROM maintenance_orders WHERE type = 'preventivo'").get().count,
      corrective: db.prepare("SELECT COUNT(*) as count FROM maintenance_orders WHERE type = 'correctivo'").get().count,
    };
    res.json(stats);
  } finally {
    db.close();
  }
});

router.get('/:id', (req, res) => {
  const db = getDb();
  try {
    const order = db.prepare(`
      SELECT mo.*,
        c.name as client_name, c.address as client_address,
        t.name as technician_name, t.phone as technician_phone,
        e.type as equipment_type, e.brand as equipment_brand,
        e.model as equipment_model, e.serial_number, e.location as equipment_location
      FROM maintenance_orders mo
      JOIN clients c ON mo.client_id = c.id
      JOIN technicians t ON mo.technician_id = t.id
      JOIN equipment e ON mo.equipment_id = e.id
      WHERE mo.id = ?
    `).get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Orden no encontrada' });
    res.json(order);
  } finally {
    db.close();
  }
});

router.post('/', (req, res) => {
  const { client_id, equipment_id, technician_id, type, priority, description, scheduled_date } = req.body;
  if (!client_id || !equipment_id || !technician_id || !type || !description) {
    return res.status(400).json({ error: 'Faltan campos requeridos' });
  }
  const db = getDb();
  try {
    const order_number = generateOrderNumber();
    const result = db.prepare(`
      INSERT INTO maintenance_orders
        (order_number, client_id, equipment_id, technician_id, type, priority, description, scheduled_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(order_number, client_id, equipment_id, technician_id, type, priority || 'normal', description, scheduled_date || null);
    res.status(201).json({ id: result.lastInsertRowid, order_number });
  } finally {
    db.close();
  }
});

router.put('/:id', (req, res) => {
  const { status, diagnosis, work_done, parts_used, observations } = req.body;
  const db = getDb();
  try {
    const order = db.prepare('SELECT * FROM maintenance_orders WHERE id = ?').get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Orden no encontrada' });

    const updates = {
      status: status || order.status,
      diagnosis: diagnosis !== undefined ? diagnosis : order.diagnosis,
      work_done: work_done !== undefined ? work_done : order.work_done,
      parts_used: parts_used !== undefined ? parts_used : order.parts_used,
      observations: observations !== undefined ? observations : order.observations,
      completed_date: status === 'completado' ? new Date().toISOString().split('T')[0] : order.completed_date,
      updated_at: new Date().toISOString(),
    };

    db.prepare(`
      UPDATE maintenance_orders SET
        status = ?, diagnosis = ?, work_done = ?, parts_used = ?,
        observations = ?, completed_date = ?, updated_at = ?
      WHERE id = ?
    `).run(
      updates.status, updates.diagnosis, updates.work_done, updates.parts_used,
      updates.observations, updates.completed_date, updates.updated_at, req.params.id
    );

    res.json({ success: true });
  } finally {
    db.close();
  }
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  try {
    const result = db.prepare('DELETE FROM maintenance_orders WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Orden no encontrada' });
    res.json({ success: true });
  } finally {
    db.close();
  }
});

module.exports = router;
