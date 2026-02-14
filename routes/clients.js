const express = require('express');
const { getDb } = require('../db/connection');

const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  try {
    const clients = db.prepare('SELECT * FROM clients ORDER BY name').all();
    res.json(clients);
  } finally {
    db.close();
  }
});

router.post('/', (req, res) => {
  const { name, address, phone, contact_person } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Nombre es requerido' });
  }
  const db = getDb();
  try {
    const result = db.prepare(
      'INSERT INTO clients (name, address, phone, contact_person) VALUES (?, ?, ?, ?)'
    ).run(name, address || null, phone || null, contact_person || null);
    res.status(201).json({ id: result.lastInsertRowid });
  } finally {
    db.close();
  }
});

router.put('/:id', (req, res) => {
  const { name, address, phone, contact_person } = req.body;
  const db = getDb();
  try {
    const result = db.prepare(
      'UPDATE clients SET name = ?, address = ?, phone = ?, contact_person = ? WHERE id = ?'
    ).run(name, address, phone, contact_person, req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    res.json({ success: true });
  } finally {
    db.close();
  }
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  try {
    const result = db.prepare('DELETE FROM clients WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    res.json({ success: true });
  } finally {
    db.close();
  }
});

module.exports = router;
