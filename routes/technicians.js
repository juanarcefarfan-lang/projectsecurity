const express = require('express');
const { getDb } = require('../db/connection');

const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  try {
    const technicians = db.prepare('SELECT * FROM technicians ORDER BY name').all();
    res.json(technicians);
  } finally {
    db.close();
  }
});

router.post('/', (req, res) => {
  const { name, email, phone, specialty } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Nombre y email son requeridos' });
  }
  const db = getDb();
  try {
    const result = db.prepare(
      'INSERT INTO technicians (name, email, phone, specialty) VALUES (?, ?, ?, ?)'
    ).run(name, email, phone || null, specialty || null);
    res.status(201).json({ id: result.lastInsertRowid });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'El email ya está registrado' });
    }
    throw err;
  } finally {
    db.close();
  }
});

router.put('/:id', (req, res) => {
  const { name, email, phone, specialty } = req.body;
  const db = getDb();
  try {
    const result = db.prepare(
      'UPDATE technicians SET name = ?, email = ?, phone = ?, specialty = ? WHERE id = ?'
    ).run(name, email, phone, specialty, req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Técnico no encontrado' });
    res.json({ success: true });
  } finally {
    db.close();
  }
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  try {
    const result = db.prepare('DELETE FROM technicians WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Técnico no encontrado' });
    res.json({ success: true });
  } finally {
    db.close();
  }
});

module.exports = router;
