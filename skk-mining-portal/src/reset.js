// Deletes the database and all uploaded files, so the next "npm start" begins fresh.
// Usage: npm run reset -- --yes
const fs = require('fs');
try { process.loadEnvFile(require('path').join(__dirname, '..', '.env')); } catch (e) {}
const path = require('path');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
if (!process.argv.includes('--yes')) {
  console.log('This deletes ALL portal data (users, uploads, overtime, leave, challenges).');
  console.log('To confirm, run:  npm run reset -- --yes');
  process.exit(0);
}
for (const f of ['skk.db', 'skk.db-wal', 'skk.db-shm']) fs.rmSync(path.join(DATA_DIR, f), { force: true });
fs.rmSync(path.join(DATA_DIR, 'uploads'), { recursive: true, force: true });
console.log('Portal data deleted. Run "npm start" to create a fresh database.');
