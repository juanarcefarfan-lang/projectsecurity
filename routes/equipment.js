const express = require('express');
const { getDb } = require('../db/connection');

const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  try {
    const { client_id } = req.query;
    let sql = `
      SELECT e.*, c.name as client_name
      FROM equipment e
      JOIN clients c ON e.client_id = c.id
    `;
    const params = [];
    if (client_id) {
      sql += ' WHERE e.client_id = ?';
      params.push(client_id);
    }
    sql += ' ORDER BY e.type';
    const equipment = db.prepare(sql).all(...params);
    res.json(equipment);
  } finally {
    db.close();
  }
});

router.post('/', (req, res) => {
  const { client_id, type, brand, model, serial_number, location, install_date } = req.body;
  if (!client_id || !type) {
    return res.status(400).json({ error: 'Cliente y tipo de equipo son requeridos' });
  }
  const db = getDb();
  try {
    const result = db.prepare(
      'INSERT INTO equipment (client_id, type, brand, model, serial_number, location, install_date) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(client_id, type, brand || null, model || null, serial_number || null, location || null, install_date || null);
    res.status(201).json({ id: result.lastInsertRowid });
  } finally {
    db.close();
  }
});

router.put('/:id', (req, res) => {
  const { client_id, type, brand, model, serial_number, location, install_date, status } = req.body;
  const db = getDb();
  try {
    const result = db.prepare(
      'UPDATE equipment SET client_id = ?, type = ?, brand = ?, model = ?, serial_number = ?, location = ?, install_date = ?, status = ? WHERE id = ?'
    ).run(client_id, type, brand, model, serial_number, location, install_date, status, req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Equipo no encontrado' });
    res.json({ success: true });
  } finally {
    db.close();
  }
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  try {
    const result = db.prepare('DELETE FROM equipment WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Equipo no encontrado' });
    res.json({ success: true });
  } finally {
    db.close();
  }
});

module.exports = router;
