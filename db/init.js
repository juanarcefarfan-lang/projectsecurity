const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'maintenance.db');

function initDatabase() {
  const db = new Database(DB_PATH);

  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS technicians (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      specialty TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT,
      phone TEXT,
      contact_person TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS equipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      brand TEXT,
      model TEXT,
      serial_number TEXT,
      location TEXT,
      install_date DATE,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (client_id) REFERENCES clients(id)
    );

    CREATE TABLE IF NOT EXISTS maintenance_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      client_id INTEGER NOT NULL,
      equipment_id INTEGER NOT NULL,
      technician_id INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('preventivo', 'correctivo')),
      priority TEXT DEFAULT 'normal' CHECK(priority IN ('baja', 'normal', 'alta', 'urgente')),
      status TEXT DEFAULT 'pendiente' CHECK(status IN ('pendiente', 'en_progreso', 'completado', 'cancelado')),
      description TEXT NOT NULL,
      diagnosis TEXT,
      work_done TEXT,
      parts_used TEXT,
      observations TEXT,
      scheduled_date DATE,
      completed_date DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (client_id) REFERENCES clients(id),
      FOREIGN KEY (equipment_id) REFERENCES equipment(id),
      FOREIGN KEY (technician_id) REFERENCES technicians(id)
    );

    CREATE INDEX IF NOT EXISTS idx_orders_status ON maintenance_orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_type ON maintenance_orders(type);
    CREATE INDEX IF NOT EXISTS idx_orders_technician ON maintenance_orders(technician_id);
    CREATE INDEX IF NOT EXISTS idx_orders_client ON maintenance_orders(client_id);
    CREATE INDEX IF NOT EXISTS idx_equipment_client ON equipment(client_id);
  `);

  // Insert sample data
  const techCount = db.prepare('SELECT COUNT(*) as count FROM technicians').get();
  if (techCount.count === 0) {
    const insertTech = db.prepare('INSERT INTO technicians (name, email, phone, specialty) VALUES (?, ?, ?, ?)');
    insertTech.run('Carlos García', 'carlos@example.com', '555-0101', 'CCTV');
    insertTech.run('María López', 'maria@example.com', '555-0102', 'Control de Acceso');
    insertTech.run('Juan Rodríguez', 'juan@example.com', '555-0103', 'Alarmas');

    const insertClient = db.prepare('INSERT INTO clients (name, address, phone, contact_person) VALUES (?, ?, ?, ?)');
    insertClient.run('Edificio Central', 'Av. Principal 123', '555-1001', 'Pedro Martínez');
    insertClient.run('Plaza Comercial Norte', 'Calle Norte 456', '555-1002', 'Ana Sánchez');

    const insertEquip = db.prepare('INSERT INTO equipment (client_id, type, brand, model, serial_number, location, install_date) VALUES (?, ?, ?, ?, ?, ?, ?)');
    insertEquip.run(1, 'Cámara IP', 'Hikvision', 'DS-2CD2143G2-I', 'HIK-001234', 'Entrada principal', '2024-01-15');
    insertEquip.run(1, 'DVR', 'Dahua', 'XVR5108HS-I3', 'DAH-005678', 'Cuarto de monitoreo', '2024-01-15');
    insertEquip.run(2, 'Control de Acceso', 'ZKTeco', 'inBio260', 'ZKT-009012', 'Puerta principal', '2024-03-20');
    insertEquip.run(2, 'Panel de Alarma', 'DSC', 'PowerSeries Neo', 'DSC-003456', 'Recepción', '2024-03-20');
  }

  db.close();
  console.log('Base de datos inicializada correctamente en:', DB_PATH);
}

initDatabase();

module.exports = { DB_PATH };
