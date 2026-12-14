// Database: SQLite file at data/skk.db (built into Node 22.13+, no install needed)
const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const seed = require('./seed-data');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'skk.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  emp_id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, title TEXT, dept TEXT,
  site_ids TEXT NOT NULL DEFAULT '[]', reports_to TEXT, joined TEXT, pass_hash TEXT NOT NULL,
  must_change INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, created_at TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, emp_id TEXT NOT NULL REFERENCES users(emp_id), created_at TEXT, expires_at TEXT
);
CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY, value INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY, by_id TEXT, by_name TEXT, by_role TEXT, dept TEXT, type TEXT, site TEXT,
  report_date TEXT, shift TEXT, file_name TEXT, stored_name TEXT, rows INTEGER, cols INTEGER,
  at TEXT, stage TEXT, note TEXT, preview TEXT, log TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS monthly_templates (
  id TEXT PRIMARY KEY, report_month TEXT NOT NULL UNIQUE, month_name TEXT NOT NULL,
  by_id TEXT NOT NULL, by_name TEXT NOT NULL, file_name TEXT NOT NULL,
  stored_name TEXT NOT NULL, at TEXT NOT NULL, sheet_count INTEGER NOT NULL,
  date_header_rows INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS monthly_workbook_locks (
  report_month TEXT PRIMARY KEY, emp_id TEXT NOT NULL, by_name TEXT NOT NULL,
  lock_token TEXT NOT NULL UNIQUE, session_token TEXT, expires_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS monthly_cell_changes (
  id TEXT PRIMARY KEY, report_month TEXT NOT NULL, sheet_name TEXT NOT NULL DEFAULT 'Sheet1',
  cell_address TEXT NOT NULL, old_value TEXT, new_value TEXT,
  by_id TEXT NOT NULL, by_name TEXT NOT NULL, dept TEXT NOT NULL, site TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL,
  decided_by TEXT, decided_name TEXT, decided_at TEXT, decision_note TEXT
);
CREATE INDEX IF NOT EXISTS idx_monthly_cell_changes_queue
  ON monthly_cell_changes(report_month, status, dept, site);
CREATE TABLE IF NOT EXISTS monthly_upload_locks (
  id INTEGER PRIMARY KEY CHECK(id = 1), emp_id TEXT NOT NULL, by_name TEXT NOT NULL,
  lock_token TEXT NOT NULL UNIQUE, session_token TEXT, expires_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS daily_production_entries (
  id TEXT PRIMARY KEY, report_month TEXT NOT NULL, report_date TEXT NOT NULL,
  values_json TEXT NOT NULL, by_id TEXT NOT NULL, by_name TEXT NOT NULL,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  UNIQUE(report_month, report_date)
);
CREATE INDEX IF NOT EXISTS idx_daily_production_month ON daily_production_entries(report_month, report_date);
CREATE TABLE IF NOT EXISTS leaves (
  id TEXT PRIMARY KEY, by_id TEXT, by_name TEXT, dept TEXT, site TEXT, type TEXT, from_date TEXT, to_date TEXT,
  reason TEXT, cover TEXT, stage TEXT, at TEXT, decided_by TEXT, decided_at TEXT
);
CREATE TABLE IF NOT EXISTS overtime (
  id TEXT PRIMARY KEY, sup_id TEXT, sup_name TEXT, site TEXT, emp TEXT, name TEXT, dept TEXT, date TEXT,
  hours REAL, reason TEXT, stage TEXT, log TEXT NOT NULL DEFAULT '[]', at TEXT
);
CREATE TABLE IF NOT EXISTS challenges (
  id TEXT PRIMARY KEY, title TEXT, site TEXT, cat TEXT, detail TEXT, raised_by TEXT, raised_id TEXT,
  raised_role TEXT, at TEXT, owner TEXT, due TEXT, instruction TEXT, status TEXT, updates TEXT NOT NULL DEFAULT '[]'
);
CREATE INDEX IF NOT EXISTS idx_up_site ON uploads(site);
CREATE INDEX IF NOT EXISTS idx_ot_stage ON overtime(stage);
`);

const workbookLockColumns = db.prepare('PRAGMA table_info(monthly_workbook_locks)').all().map(c => c.name);
if (!workbookLockColumns.includes('session_token')) db.exec('ALTER TABLE monthly_workbook_locks ADD COLUMN session_token TEXT');

function nextId(prefix) {
  const row = db.prepare('SELECT value FROM counters WHERE name = ?').get(prefix);
  const v = (row ? row.value : 1000) + 1;
  db.prepare('INSERT INTO counters(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value').run(prefix, v);
  return `${prefix}-${v}`;
}
function getSetting(k) { const r = db.prepare('SELECT value FROM settings WHERE key=?').get(k); return r ? JSON.parse(r.value) : null; }
function setSetting(k, v) { db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, JSON.stringify(v)); }

function seedIfEmpty() {
  const n = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (n > 0) { setSetting('sites', seed.sites); setSetting('production', seed.production); return false; }
  const pw = process.env.SEED_PASSWORD || 'Skk@2026';
  const hash = bcrypt.hashSync(pw, 10);
  const now = new Date().toISOString();
  const ins = db.prepare(`INSERT INTO users(emp_id,name,role,title,dept,site_ids,reports_to,joined,pass_hash,must_change,active,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,0,1,?)`);
  for (const u of seed.users) ins.run(u.id, u.name, u.role, u.title, u.dept, JSON.stringify(u.sites), u.reportsTo, u.joined, hash, now);
  setSetting('sites', seed.sites);
  setSetting('production', seed.production);

  if (process.env.SEED_SAMPLE !== 'false') {
    const s = seed.sample;
    const iu = db.prepare(`INSERT INTO uploads(id,by_id,by_name,by_role,dept,type,site,report_date,shift,file_name,stored_name,rows,cols,at,stage,note,preview)
      VALUES(?,?,?,?,?,?,?,?,?,?,NULL,?,?,?,?,'',NULL)`);
    s.uploads.forEach(u => iu.run(u.id, u.byId, u.by, 'supervisor', u.dept, u.type, u.site, u.at.slice(0, 10), 'All shifts', u.file, u.rows, u.cols, u.at, u.stage));
    const il = db.prepare(`INSERT INTO leaves(id,by_id,by_name,dept,site,type,from_date,to_date,reason,cover,stage,at) VALUES(?,?,?,?,?,?,?,?,?,'',?,?)`);
    s.leaves.forEach(l => il.run(l.id, l.byId, l.by, l.dept, l.site, l.type, l.from, l.to, l.reason, l.stage, l.at));
    const io = db.prepare(`INSERT INTO overtime(id,sup_id,sup_name,site,emp,name,dept,date,hours,reason,stage,log,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    s.ot.forEach(x => io.run(x.id, x.sup, x.supName, x.site, x.emp, x.name, x.dept, x.date, x.hours, x.reason, x.stage, JSON.stringify(x.log), x.date + 'T19:00'));
    const ic = db.prepare(`INSERT INTO challenges(id,title,site,cat,detail,raised_by,raised_id,raised_role,at,owner,due,instruction,status,updates) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    s.ch.forEach(c => ic.run(c.id, c.title, c.site, c.cat, c.detail, c.raisedBy, c.raisedId, c.raisedRole, c.at, c.owner, c.due, c.instruction, c.status, JSON.stringify(c.updates)));
    db.prepare("INSERT INTO counters(name,value) VALUES('U',1050),('L',1050),('OT',1050),('C',1050) ON CONFLICT(name) DO NOTHING").run();
  }
  console.log(`Database created. All seeded accounts use the password: ${pw}`);
  return true;
}

// Adds starting accounts introduced in later versions (e.g. Site HR) to an existing database.
// Never touches accounts that already exist, except renaming the old generic HR title.
function ensureSeedUsers() {
  const pw = process.env.SEED_PASSWORD || 'Skk@2026';
  const demoIds = ['SUP-10482','DH-2031','DH-2045','PM-0507','HR-3105','HR-3002','CEO-0001'];
  const remove = db.prepare('DELETE FROM users WHERE emp_id = ?');
  const removeSessions = db.prepare('DELETE FROM sessions WHERE emp_id = ?');
  for (const id of demoIds) { removeSessions.run(id); remove.run(id); }
  // Replace the legacy nine-site list with the 17 approved management locations.
  setSetting('sites', seed.sites);
  setSetting('production', seed.production);
  db.prepare('DELETE FROM monthly_cell_changes WHERE by_id IN (' + demoIds.map(() => '?').join(',') + ')').run(...demoIds);
  let hash = null;
  for (const u of seed.users) {
    if (db.prepare('SELECT 1 FROM users WHERE emp_id = ?').get(u.id)) continue;
    hash = hash || bcrypt.hashSync(pw, 10);
    db.prepare(`INSERT INTO users(emp_id,name,role,title,dept,site_ids,reports_to,joined,pass_hash,must_change,active,created_at) VALUES(?,?,?,?,?,?,?,?,?,0,1,?)`)
      .run(u.id, u.name, u.role, u.title, u.dept, JSON.stringify(u.sites), u.reportsTo, u.joined, hash, new Date().toISOString());
    console.log(`Added starting account ${u.id} (${u.title}).`);
  }
  // Remove legacy demo transactions that refer to deleted demo identities and old sites.
  for (const table of ['uploads','leaves','overtime','challenges']) {
    const ownerColumn = table === 'uploads' || table === 'leaves' ? 'by_id' : table === 'overtime' ? 'sup_id' : 'raised_id';
    db.prepare(`DELETE FROM ${table} WHERE ${ownerColumn} IN (${demoIds.map(() => '?').join(',')})`).run(...demoIds);
  }
  db.prepare("DELETE FROM monthly_cell_changes WHERE by_id IN (SELECT emp_id FROM users WHERE emp_id LIKE 'SUP-%' AND emp_id NOT IN (SELECT emp_id FROM users))").run();
  db.prepare("DELETE FROM sessions WHERE emp_id NOT IN (SELECT emp_id FROM users)").run();
}

module.exports = { db, nextId, getSetting, setSetting, seedIfEmpty, ensureSeedUsers, UPLOAD_DIR, DATA_DIR };
