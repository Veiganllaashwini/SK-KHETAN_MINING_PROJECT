// S.K. Khetan Group — Mining Employee Portal (server)
// Run: npm install  →  npm start  →  open http://localhost:3000
try { process.loadEnvFile(require('path').join(__dirname, '.env')); } catch (e) { /* no .env file: defaults are used */ }
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const ExcelJS = require('exceljs');
const { db, nextId, getSetting, seedIfEmpty, ensureSeedUsers, UPLOAD_DIR } = require('./src/db');

const PORT = +process.env.PORT || 3000;
const DEMO_MODE = process.env.DEMO_MODE !== 'false';           // shows demo accounts on the login page
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';     // set true when the site runs on https
const SESSION_DAYS = 7;
seedIfEmpty();
ensureSeedUsers();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '200kb' }));
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'same-origin' });
  if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  if (req.method !== 'GET' && req.path.startsWith('/api/')) {             // block cross-site form posts
    const o = req.get('origin');
    if (o && new URL(o).host !== req.get('host')) return res.status(403).json({ error: 'Request blocked.' });
  }
  next();
});
app.use(express.static(path.join(__dirname, 'public'), { etag: true, maxAge: 0 }));

/* ---------------- helpers ---------------- */
const ROLE_STAGE = { depthead: 'dh', pm: 'pm', hr: 'hr', ceo: 'ceo' };
const NEXT_OT = { dh: 'pm', pm: 'hr', hr: 'done' };
// Leave goes to the person's own head only. Heads of department (Dept Heads, PMs, Head Office HR) are approved by the CEO only.
// Supervisors -> their Department Head at the same site. Site HR -> Head Office HR.
const leaveStageFor = u => u.role === 'supervisor' ? 'dh' : u.role === 'hr' && !isHeadOfficeHR(u) ? 'hohr' : 'ceo';
const leaveKeyOf = u => u.role === 'ceo' ? 'ceo' : u.role === 'depthead' ? 'dh' : isHeadOfficeHR(u) ? 'hohr' : null;
const ROLE_LABEL = { supervisor: 'Supervisor', depthead: 'Dept Head', pm: 'Project Manager', hr: 'HR', ceo: 'CEO' };
const REPORT_TYPES = ['Daily Production Report', 'Attendance Sheet', 'Overtime Sheet', 'Equipment Hours & Breakdowns', 'Diesel (HSD) Consumption', 'Blasting & Explosives Register', 'Safety: Incidents / Near-miss / Toolbox Talk'];
const ROLES = ['supervisor', 'depthead', 'pm', 'hr', 'ceo'];

function istNow() { return new Date(Date.now() + 5.5 * 3600e3).toISOString(); }   // India time
const today = () => istNow().slice(0, 10);
const nowISO = () => istNow().slice(0, 16);
const sites = () => getSetting('sites');
const J = (s, d) => { try { return JSON.parse(s); } catch { return d; } };
const str = (v, max = 500) => String(v ?? '').trim().slice(0, max);
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

function userOut(u) {
  return { id: u.emp_id, name: u.name, role: u.role, title: u.title, dept: u.dept, sites: J(u.site_ids, []),
    reportsTo: u.reports_to, joined: u.joined, active: !!u.active, mustChange: !!u.must_change };
}
function siteNames(u) { const all = sites(); return J(u.site_ids, []).map(i => all[i] && all[i].name).filter(Boolean); }
const siteIds = u => J(u.site_ids, []);
const isCEO = u => u.role === 'ceo';
// Head Office HR = an HR login linked to every site. Site HR = an HR login linked to one (or a few) sites.
const isHeadOfficeHR = u => u.role === 'hr' && siteIds(u).length >= sites().length;
// Only the CEO sees every site. Everyone else (including HR) sees only the sites on their login.
function inScope(u, site) { return isCEO(u) || site === 'All mining sites' || siteNames(u).includes(site); }
const shareSite = (a, b) => siteIds(a).some(i => siteIds(b).includes(i));
// Can this manager (HR / CEO) see and change this employee's login?
function canManage(mgr, t) {
  if (isCEO(mgr)) return true;
  if (t.role === 'ceo') return false;
  if (isHeadOfficeHR(mgr)) return true;
  const mine = siteIds(mgr), ts = siteIds(t);
  return ts.length > 0 && ts.every(i => mine.includes(i));
}

function parseCookies(req) {
  const out = {}; (req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}
function auth(req, res, next) {
  const tok = parseCookies(req).skk_session;
  if (!tok) return bad(res, 'Please sign in.', 401);
  const s = db.prepare('SELECT * FROM sessions WHERE token = ?').get(tok);
  if (!s || s.expires_at < new Date().toISOString()) return bad(res, 'Your session has ended. Please sign in again.', 401);
  const u = db.prepare('SELECT * FROM users WHERE emp_id = ? AND active = 1').get(s.emp_id);
  if (!u) return bad(res, 'This account is not active.', 401);
  req.user = u; req.user._sessionToken = tok; req.token = tok; next();
}
const allow = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : bad(res, 'Your role cannot do this.', 403);

/* ---------------- auth routes ---------------- */
const fails = new Map();   // simple brute-force guard: 8 wrong tries per 15 min per ID+IP
app.post('/api/login', (req, res) => {
  const id = str(req.body.id, 40).toUpperCase(), pw = String(req.body.password || '');
  const key = id + '|' + req.ip, f = fails.get(key);
  if (f && f.n >= 8 && Date.now() - f.t < 15 * 60e3) return bad(res, 'Too many wrong attempts. Wait 15 minutes or ask HR to reset your password.', 429);
  const u = db.prepare('SELECT * FROM users WHERE emp_id = ?').get(id);
  if (!u || !u.active || !bcrypt.compareSync(pw, u.pass_hash)) {
    fails.set(key, { n: (f && Date.now() - f.t < 15 * 60e3 ? f.n : 0) + 1, t: Date.now() });
    return bad(res, !u ? 'Employee ID not found. Check the ID on your ID card.' : !u.active ? 'This account is switched off. Contact HR.' : 'Wrong password. Try again or ask HR to reset it.', 401);
  }
  fails.delete(key);
  const token = crypto.randomBytes(32).toString('hex');
  const exp = new Date(Date.now() + SESSION_DAYS * 864e5);
  db.prepare('INSERT INTO sessions(token,emp_id,created_at,expires_at) VALUES(?,?,?,?)').run(token, u.emp_id, new Date().toISOString(), exp.toISOString());
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(new Date().toISOString());
  res.cookie('skk_session', token, { httpOnly: true, sameSite: 'lax', secure: COOKIE_SECURE, expires: exp, path: '/' });
  res.json({ ok: true });
});
app.post('/api/logout', auth, (req, res) => {
  // Release any editor/upload reservations owned by this exact login session
  // before invalidating the session, so the next supervisor is not blocked.
  db.prepare('DELETE FROM monthly_workbook_locks WHERE session_token = ?').run(req.token);
  db.prepare('DELETE FROM monthly_upload_locks WHERE session_token = ?').run(req.token);
  db.prepare('DELETE FROM sessions WHERE token = ?').run(req.token);
  res.clearCookie('skk_session', { path: '/' }); res.json({ ok: true });
});
app.post('/api/password', auth, (req, res) => {
  const cur = String(req.body.current || ''), nw = String(req.body.password || '');
  if (!bcrypt.compareSync(cur, req.user.pass_hash)) return bad(res, 'Current password is wrong.');
  if (nw.length < 8 || !/[A-Za-z]/.test(nw) || !/\d/.test(nw)) return bad(res, 'New password needs at least 8 characters with letters and numbers.');
  if (nw === cur) return bad(res, 'New password must be different from the current one.');
  db.prepare('UPDATE users SET pass_hash = ?, must_change = 0 WHERE emp_id = ?').run(bcrypt.hashSync(nw, 10), req.user.emp_id);
  db.prepare('DELETE FROM sessions WHERE emp_id = ? AND token <> ?').run(req.user.emp_id, req.token);
  res.json({ ok: true });
});
app.get('/api/config', (req, res) => {
  const out = { demo: DEMO_MODE };
  if (DEMO_MODE) out.accounts = db.prepare("SELECT emp_id, name, title FROM users WHERE active = 1 AND emp_id IN ('CEO-0001','HR-3001','PM-5001','DH-2001','DH-2002','DH-2003','SUP-10001','SUP-10002','SUP-10003') ORDER BY CASE role WHEN 'ceo' THEN 1 WHEN 'hr' THEN 2 WHEN 'pm' THEN 3 WHEN 'depthead' THEN 4 ELSE 5 END, emp_id").all();
  if (DEMO_MODE) out.password = process.env.SEED_PASSWORD || 'Skk@2026';
  res.json(out);
});

/* ---------------- state (everything a dashboard needs, filtered by role) ---------------- */
const rowUpload = r => ({ id: r.id, by: r.by_name, byId: r.by_id, byRole: r.by_role, dept: r.dept, type: r.type, site: r.site, date: r.report_date, shift: r.shift,
  file: r.file_name, hasFile: !!r.stored_name, rows: r.rows, cols: r.cols, at: r.at, stage: r.stage, note: r.note, log: J(r.log, []), preview: J(r.preview, null) });
const rowLeave = r => ({ id: r.id, by: r.by_name, byId: r.by_id, dept: r.dept, site: r.site, type: r.type, from: r.from_date, to: r.to_date, reason: r.reason, cover: r.cover, stage: r.stage, at: r.at, decidedBy: r.decided_by });
const rowOT = r => ({ id: r.id, sup: r.sup_id, supName: r.sup_name, site: r.site, emp: r.emp, name: r.name, dept: r.dept, date: r.date, hours: r.hours, reason: r.reason, stage: r.stage, log: J(r.log, []) });
const rowCh = r => ({ id: r.id, title: r.title, site: r.site, cat: r.cat, detail: r.detail, raisedBy: r.raised_by, raisedId: r.raised_id, raisedRole: r.raised_role, at: r.at, owner: r.owner, due: r.due, instruction: r.instruction, status: r.status, updates: J(r.updates, []) });

app.get('/api/state', auth, (req, res) => {
  const u = req.user, me = u.emp_id;
  const uploads = db.prepare('SELECT * FROM uploads ORDER BY at DESC LIMIT 2000').all().filter(r => inScope(u, r.site) && (u.role !== 'depthead' || r.dept === u.dept || r.by_id === me)).map(rowUpload);
  let ot = db.prepare('SELECT * FROM overtime ORDER BY date DESC, id DESC LIMIT 3000').all();
  ot = ot.filter(r => isCEO(u) || (u.role === 'hr' && inScope(u, r.site)) || (u.role === 'pm' && inScope(u, r.site)) || (u.role === 'depthead' && inScope(u, r.site) && r.dept === u.dept) || r.sup_id === me);
  let lv = db.prepare('SELECT * FROM leaves ORDER BY at DESC LIMIT 3000').all();
  lv = lv.filter(r => isCEO(u) || r.by_id === me || (u.role === 'hr' && inScope(u, r.site)) || (u.role === 'pm' && inScope(u, r.site)) || (u.role === 'depthead' && inScope(u, r.site) && r.dept === u.dept));
  let ch = db.prepare('SELECT * FROM challenges ORDER BY at DESC').all();
  if (u.role !== 'ceo') ch = ch.filter(r => r.owner === me || r.raised_id === me);
  const users = db.prepare('SELECT * FROM users WHERE active = 1').all().filter(x => isCEO(u) || x.role === 'ceo' || x.emp_id === me || shareSite(u, x)).map(x => { const o = userOut(x); delete o.mustChange; return o; });
  res.json({ me: userOut(u), today: today(), now: nowISO(), sites: sites(), production: getSetting('production'), reportTypes: REPORT_TYPES,
    users, uploads, ot: ot.map(rowOT), leaves: lv.map(rowLeave), ch: ch.map(rowCh) });
});

/* ---------------- Excel uploads ---------------- */
const upload = multer({
  storage: multer.diskStorage({ destination: UPLOAD_DIR, filename: (req, f, cb) => cb(null, crypto.randomBytes(12).toString('hex') + path.extname(f.originalname).toLowerCase()) }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, f, cb) => cb(null, ['.xlsx', '.xls', '.csv'].includes(path.extname(f.originalname).toLowerCase()))
});
const monthlyUpload = multer({
  storage: multer.diskStorage({ destination: UPLOAD_DIR, filename: (req, f, cb) => cb(null, crypto.randomBytes(12).toString('hex') + '.xlsx') }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, f, cb) => cb(null, path.extname(f.originalname).toLowerCase() === '.xlsx')
});
function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
}
function excelDateKey(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  return null;
}
async function inferReportMonth(filePath) {
  const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(filePath);
  const main = wb.getWorksheet('Sheet1');
  if (!main) return null;
  let month = null;
  main.eachRow({ includeEmpty: false }, row => {
    if (month) return;
    const firstDay = excelDateKey(row.getCell(4).value);
    if (firstDay && /^\d{4}-\d{2}-01$/.test(firstDay)) month = firstDay.slice(0, 7);
  });
  return month;
}
async function validateMonthlyTemplate(filePath, month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return 'Choose a valid reporting month.';
  const [year, monthNo] = month.split('-').map(Number), monthName = monthLabel(month);
  const days = new Date(Date.UTC(year, monthNo, 0)).getUTCDate();
  const expected = Array.from({ length: days }, (_, i) => new Date(Date.UTC(year, monthNo - 1, i + 1)).toISOString().slice(0, 10));
  const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(filePath);
  if (wb.worksheets.length !== 2 || wb.worksheets.map(s => s.name).join('|') !== `Sheet1|${monthName}`)
    return `Incorrect Excel uploaded. Required sheet order: Sheet1, ${monthName}.`;
  const main = wb.getWorksheet('Sheet1'); let dateHeaderRows = 0, summaryHeaderFound = false;
  let mismatch = false;
  main.eachRow({ includeEmpty: false }, row => {
    if (excelDateKey(row.getCell(4).value) !== expected[0]) return;
    dateHeaderRows++;
    const actual = [];
    for (let col = 4; col < 4 + days + 2; col++) actual.push(excelDateKey(row.getCell(col).value));
    if (actual.slice(0, days).join('|') !== expected.join('|') || actual.slice(days).some(Boolean)) mismatch = true;
    if (String(row.getCell(4 + days).value ?? '').trim().toLowerCase() === 'total' &&
        String(row.getCell(5 + days).value ?? '').trim().toLowerCase() === 'balance') summaryHeaderFound = true;
  });
  if (!dateHeaderRows) return 'Incorrect Excel uploaded. No daily date header rows were found in Sheet1.';
  if (mismatch) return `Incorrect Excel uploaded. Date headers must contain exactly 1–${days} for the selected month, with no extra date columns.`;
  if (!summaryHeaderFound) return 'Incorrect Excel uploaded. Total and Balance columns must follow the last date.';
  const summaryHead = wb.getWorksheet(monthName).getRow(5);
  if (String(summaryHead.getCell(2).value ?? '').trim() !== 'Category' ||
      String(summaryHead.getCell(3).value ?? '').trim() !== 'Particulars' ||
      String(summaryHead.getCell(4).value ?? '').trim() !== 'UOM')
    return `Incorrect Excel uploaded. The ${monthName} summary sheet headings do not match the SKK template.`;
  return { monthName, dateHeaderRows, sheetCount: wb.worksheets.length };
}
const MONTHLY_UPLOAD_LOCK_MS = 2 * 60 * 1000;
function currentMonthlyUploadLock() {
  const now = new Date().toISOString();
  db.prepare('DELETE FROM monthly_upload_locks WHERE id=1 AND expires_at<=?').run(now);
  return db.prepare('SELECT * FROM monthly_upload_locks WHERE id=1').get() || null;
}
app.get('/api/monthly-templates/upload-lock', auth, allow('supervisor'), (req,res) => {
  const row=currentMonthlyUploadLock();
  res.json(row ? {locked:true,owner:row.by_name,sameUserOtherDevice:row.emp_id===req.user.emp_id && row.session_token!==req.token} : {locked:false,owner:null,sameUserOtherDevice:false});
});
app.post('/api/monthly-templates/upload-lock/acquire', auth, allow('supervisor'), (req,res) => {
  const now=new Date(), nowIso=now.toISOString(), expires=new Date(now.getTime()+MONTHLY_UPLOAD_LOCK_MS).toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    const row=db.prepare('SELECT * FROM monthly_upload_locks WHERE id=1').get();
    if(row && row.expires_at>nowIso) {
      db.exec('COMMIT');
      return res.json({acquired:false,locked:true,owner:row.by_name,sameUserOtherDevice:row.emp_id===req.user.emp_id && row.session_token!==req.token});
    }
    db.prepare('DELETE FROM monthly_upload_locks WHERE id=1').run();
    const token=crypto.randomBytes(32).toString('hex');
    db.prepare('INSERT INTO monthly_upload_locks(id,emp_id,by_name,lock_token,session_token,expires_at,updated_at) VALUES(1,?,?,?,?,?,?)')
      .run(req.user.emp_id,req.user.name,token,req.token,expires,nowIso);
    db.exec('COMMIT'); res.json({acquired:true,token,owner:req.user.name,expiresAt:expires});
  } catch(e) { try{db.exec('ROLLBACK');}catch(_){} console.error('Monthly upload lock failed:',e); return bad(res,'Could not reserve the monthly workbook upload.',500); }
});
app.post('/api/monthly-templates/upload-lock/release', auth, allow('supervisor'), (req,res) => {
  const token=str(req.body && req.body.lockToken,100);
  const result=db.prepare('DELETE FROM monthly_upload_locks WHERE id=1 AND emp_id=? AND session_token=? AND lock_token=?').run(req.user.emp_id,req.token,token);
  res.json({ok:true,released:!!result.changes});
});
app.get('/api/monthly-templates', auth, allow('supervisor', 'depthead'), (req, res) => {
  res.json(db.prepare('SELECT report_month, month_name, file_name, at, by_name FROM monthly_templates ORDER BY report_month DESC').all());
});
app.post('/api/monthly-templates', auth, allow('supervisor'), monthlyUpload.single('file'), async (req, res) => {
  const f = req.file;
  if (!f) return bad(res, 'Choose the SKK monthly production workbook in .xlsx format (up to 10 MB).');
  const uploadToken=str(req.body && req.body.uploadLockToken,100);
  const owned=db.prepare('SELECT 1 FROM monthly_upload_locks WHERE id=1 AND emp_id=? AND session_token=? AND lock_token=? AND expires_at>?')
    .get(req.user.emp_id,req.token,uploadToken,new Date().toISOString());
  const drop=msg => {
    fs.unlink(f.path,()=>{});
    if(uploadToken) db.prepare('DELETE FROM monthly_upload_locks WHERE id=1 AND emp_id=? AND session_token=? AND lock_token=?').run(req.user.emp_id,req.token,uploadToken);
    return bad(res,msg);
  };
  if(!owned) return drop('Another supervisor or another device is uploading a monthly workbook. Please wait and try again.');
  let month = str(req.body.month, 7);
  if (!month) { try { month = await inferReportMonth(f.path); } catch (e) { return drop('Could not detect the reporting month from Sheet1 date headers.'); } }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return drop('Choose a valid reporting month.');
  if (db.prepare('SELECT 1 FROM monthly_templates WHERE report_month = ?').get(month))
    return drop('A monthly production template has already been uploaded for this month.');
  let validation;
  try { validation = await validateMonthlyTemplate(f.path, month); }
  catch (e) { return drop('Could not read this workbook. Please upload a valid .xlsx file.'); }
  if (typeof validation === 'string') return drop(validation);
  const id = nextId('MT');
  try {
    db.prepare('INSERT INTO monthly_templates(id,report_month,month_name,by_id,by_name,file_name,stored_name,at,sheet_count,date_header_rows) VALUES(?,?,?,?,?,?,?,?,?,?)')
      .run(id, month, validation.monthName, req.user.emp_id, req.user.name, path.basename(f.originalname).slice(0, 150), path.basename(f.path), nowISO(), validation.sheetCount, validation.dateHeaderRows);
  } catch (e) { return drop('A template for this month already exists. Refresh and check monthly uploads.'); }
  db.prepare('DELETE FROM monthly_upload_locks WHERE id=1 AND emp_id=? AND session_token=? AND lock_token=?').run(req.user.emp_id,req.token,uploadToken);
  res.json({ ok: true, id, month, monthName: validation.monthName, dateHeaderRows: validation.dateHeaderRows });
});

/* ---------------- monthly workbook spreadsheet editor ---------------- */
function workbookCellValue(cell) {
  const v = cell.value;
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') {
    if (v.formula) return { formula: v.formula, value: v.result ?? '' };
    if (v.richText) return v.richText.map(x => x.text).join('');
    if (v.text) return v.text;
    if (v.result !== undefined) return v.result;
    return '';
  }
  return v;
}
function excelColor(color) {
  if (!color) return null;
  if (color.argb) return '#' + color.argb.slice(-6);
  if (color.rgb) return '#' + color.rgb.slice(-6);
  return null;
}

function recalculateProductionWorkbook(wb) {
  const main = wb.getWorksheet('Sheet1');
  const summary = wb.worksheets.find(ws => ws !== main && ws.name !== 'Sheet2');
  if (!main || !summary) throw new Error('Sheet1 or monthly analysis sheet is missing.');

  // The daily columns are D:AG (30 days); AH is Total and AI is Balance.
  for (let row = 1; row <= main.rowCount; row++) {
    const total = main.getCell(row, 34), balance = main.getCell(row, 35);
    if (typeof total.value === 'object' && total.value && total.value.formula) {
      total.value = { formula: `SUM(D${row}:AG${row})`, result: 0 };
    }
    if (typeof balance.value === 'object' && balance.value && balance.value.formula) {
      balance.value = { formula: `B${row}-AH${row}`, result: 0 };
    }
  }
  // Achieved Target must link to Sheet1 Total (AH), never Balance (AI).
  for (let row = 1; row <= summary.rowCount; row++) {
    const cell = summary.getCell(row, 7), v = cell.value;
    if (v && typeof v === 'object' && v.formula && /Sheet1!\$?AI\$?\d+/i.test(v.formula)) {
      cell.value = { formula: v.formula.replace('AI', 'AH'), result: 0 };
    }
  }

  const active = new Set();
  const evaluateCell = (ws, address) => {
    const key = ws.name + '!' + address;
    if (active.has(key)) return null;
    const cell = ws.getCell(address), v = cell.value;
    if (typeof v === 'number') return v;
    if (v == null || v === '') return 0;
    if (!(v && typeof v === 'object' && v.formula)) return typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : 0;
    active.add(key);
    const formula = String(v.formula).replace(/^=/, '').trim();
    let result = null;
    const sum = formula.match(/^SUM\(([A-Z]+\d+):([A-Z]+\d+)\)$/i);
    if (sum) {
      const parse = a => { const m=a.match(/^([A-Z]+)(\d+)$/i); let c=0; for(const ch of m[1].toUpperCase()) c=c*26+ch.charCodeAt(0)-64; return {c,r:+m[2]}; };
      const a=parse(sum[1]), b=parse(sum[2]); let total=0;
      for(let rr=a.r;rr<=b.r;rr++) for(let cc=a.c;cc<=b.c;cc++){ const x=evaluateCell(ws, ws.getCell(rr,cc).address); if(typeof x==='number') total+=x; }
      result=total;
    } else {
      const iferr = formula.match(/^IFERROR\((.*),\s*["']([^"']*)["']\)$/i);
      const expr = iferr ? iferr[1] : formula;
      try {
        const tokens = expr.match(/(?:Sheet1!)?\$?[A-Z]{1,3}\$?\d+|\d+(?:\.\d+)?|[()+*/-]/gi);
        if (!tokens || tokens.join('').toUpperCase() !== expr.replace(/\s+/g,'').toUpperCase().replace(/^\+/,'+')) throw new Error('Unsupported formula');
        let pos=0;
        const primary=()=>{ const t=tokens[pos++]; if(t==='('){const n=add();if(tokens[pos++]!==')')throw new Error('Parenthesis');return n;} if(t==='+'||t==='-'){const n=primary();return t==='-'?-n:n;} if(!t)throw new Error('Missing value'); if(/^\d/.test(t))return Number(t);
          const parts=t.split('!'), ref=parts.length===2?parts[1]:t, target=parts.length===2?wb.getWorksheet(parts[0]):ws;
          if(!target)throw new Error('Unknown sheet'); return evaluateCell(target,ref.replace(/\$/g,'')) ?? 0; };
        const mul=()=>{let n=primary();while(tokens[pos]==='*'||tokens[pos]==='/'){const op=tokens[pos++],b=primary();n=op==='*'?n*b:(b===0?NaN:n/b);}return n;};
        const add=()=>{let n=mul();while(tokens[pos]==='+'||tokens[pos]==='-'){const op=tokens[pos++],b=mul();n=op==='+'?n+b:n-b;}return n;};
        const n=add(); if(pos!==tokens.length)throw new Error('Trailing formula'); result=Number.isFinite(n)?n:null;
      } catch { result=null; }
      if(result===null && iferr) result=iferr[2];
    }
    active.delete(key);
    if(result===null || result===undefined) return null;
    cell.value = { formula: v.formula, result };
    return result;
  };
  for (const ws of [main, summary]) {
    ws.eachRow({ includeEmpty: false }, row => row.eachCell({ includeEmpty: false }, cell => {
      if (cell.value && typeof cell.value === 'object' && cell.value.formula) evaluateCell(ws, cell.address);
    }));
  }
  wb.calcProperties = { ...(wb.calcProperties || {}), calcMode: 'auto', fullCalcOnLoad: true, forceFullCalc: true };
}

function workbookGrid(ws, editable, pendingByAddress = new Map()) {
  const rows = [];
  for (let r = 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r), cells = [];
    for (let c = 1; c <= ws.columnCount; c++) {
      const cell = row.getCell(c), value = workbookCellValue(cell);
      const fill = cell.fill && cell.fill.type === 'pattern' && cell.fill.pattern === 'solid' ? excelColor(cell.fill.fgColor) : null;
      const fontColor = excelColor(cell.font && cell.font.color);
      const border = {};
      for (const side of ['top','right','bottom','left']) {
        const edge = cell.border && cell.border[side];
        if (edge && edge.style) border[side] = { style: edge.style, color: excelColor(edge.color) || '#B7C3CC' };
      }
      const pendingChange = pendingByAddress.get(String(cell.address).toUpperCase()) || null;
      cells.push({
        address: cell.address, value, pendingChange,
        editable: !!editable && !pendingChange && cell.type !== ExcelJS.ValueType.Date && !(value && typeof value === 'object' && value.formula),
        style: { fill, bold: !!(cell.font && cell.font.bold), italic: !!(cell.font && cell.font.italic),
          fontColor, fontSize: cell.font && cell.font.size || null,
          horizontal: cell.alignment && cell.alignment.horizontal || null,
          vertical: cell.alignment && cell.alignment.vertical || null,
          wrap: !!(cell.alignment && cell.alignment.wrapText), border }
      });
    }
    rows.push(cells);
  }
  const widths = [];
  for (let c = 1; c <= ws.columnCount; c++) widths.push(Math.max(64, Math.min(320, Math.round(((ws.getColumn(c).width || 12) * 7) + 18))));
  return { name: ws.name, rows, rowCount: ws.rowCount, columnCount: ws.columnCount, widths,
    rowHeights: rows.map((_, i) => ws.getRow(i + 1).height || 22),
    merges: ws.model && ws.model.merges || [] };
}
const WORKBOOK_LOCK_MS = 60 * 1000;
function activeWorkbookLock(month) {
  const now = new Date().toISOString();
  // A lock is valid only while its owning login session still exists and is unexpired.
  // This also recovers immediately if a browser closes or a logout request is interrupted.
  db.prepare(`DELETE FROM monthly_workbook_locks
    WHERE report_month = ?
      AND (expires_at <= ? OR NOT EXISTS (
        SELECT 1 FROM sessions s
        WHERE s.token = monthly_workbook_locks.session_token AND s.expires_at > ?
      ))`).run(month, now, now);
  return db.prepare('SELECT emp_id, by_name, expires_at, lock_token, session_token FROM monthly_workbook_locks WHERE report_month = ?').get(month) || null;
}
function workbookLockView(row, user) {
  return row ? { locked:true, owner:row.by_name, expiresAt:row.expires_at, isMine:row.emp_id===user.emp_id,
    sameUserOtherDevice:row.emp_id===user.emp_id && row.session_token!==user._sessionToken } :
    { locked:false, owner:null, expiresAt:null, isMine:false, sameUserOtherDevice:false };
}
app.get('/api/monthly-workbook/:month/lock', auth, allow('supervisor'), (req, res) => {
  const month = str(req.params.month, 7);
  if (!dailyTemplate(month)) return bad(res, 'Monthly workbook not found.', 404);
  res.json(workbookLockView(activeWorkbookLock(month), req.user));
});
app.post('/api/monthly-workbook/:month/lock/acquire', auth, allow('supervisor'), (req, res) => {
  const month = str(req.params.month, 7);
  if (!dailyTemplate(month)) return bad(res, 'Monthly workbook not found.', 404);
  const now = new Date(), nowIso = now.toISOString(), expires = new Date(now.getTime() + WORKBOOK_LOCK_MS).toISOString();
  const supplied = str(req.body && req.body.lockToken, 100);
  db.exec('BEGIN IMMEDIATE');
  try {
    // Clear expired locks and locks whose owning login session has already ended.
    db.prepare(`DELETE FROM monthly_workbook_locks
      WHERE report_month = ?
        AND (expires_at <= ? OR NOT EXISTS (
          SELECT 1 FROM sessions s
          WHERE s.token = monthly_workbook_locks.session_token AND s.expires_at > ?
        ))`).run(month, nowIso, nowIso);
    let row = db.prepare('SELECT emp_id, by_name, expires_at, lock_token, session_token FROM monthly_workbook_locks WHERE report_month = ?').get(month);
    if (row && row.expires_at > nowIso) {
      // A page refresh keeps the same authenticated session but loses the in-memory
      // lock token. Let that exact session recover its existing lock and token.
      // A different device/login has a different session token and remains blocked.
      if (row.emp_id === req.user.emp_id && row.session_token === req.token &&
          (!supplied || supplied === row.lock_token)) {
        db.prepare('UPDATE monthly_workbook_locks SET expires_at = ?, updated_at = ? WHERE report_month = ? AND lock_token = ? AND session_token = ?')
          .run(expires, nowIso, month, row.lock_token, req.token);
        row = { ...row, expires_at: expires };
        db.exec('COMMIT');
        return res.json({ acquired: true, token: row.lock_token, ...workbookLockView(row, req.user) });
      }
      db.exec('COMMIT');
      return res.json({ acquired: false, ...workbookLockView(row, req.user) });
    }
    db.prepare('DELETE FROM monthly_workbook_locks WHERE report_month = ?').run(month);
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare('INSERT INTO monthly_workbook_locks(report_month, emp_id, by_name, lock_token, session_token, expires_at, updated_at) VALUES(?,?,?,?,?,?,?)')
      .run(month, req.user.emp_id, req.user.name, token, req.token, expires, nowIso);
    db.exec('COMMIT');
    return res.json({ acquired: true, token, ...workbookLockView({ emp_id: req.user.emp_id, by_name: req.user.name, session_token: req.token, expires_at: expires }, req.user) });
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch (_) {}
    console.error('Workbook lock acquire failed:', e);
    return bad(res, 'Could not acquire workbook editing access.', 500);
  }
});
app.post('/api/monthly-workbook/:month/lock/heartbeat', auth, allow('supervisor'), (req, res) => {
  const month = str(req.params.month, 7), token = str(req.body && req.body.lockToken, 100);
  if (!token) return bad(res, 'Editing lock token is required.', 423);
  const now = new Date(), nowIso = now.toISOString(), expires = new Date(now.getTime() + WORKBOOK_LOCK_MS).toISOString();
  const result = db.prepare('UPDATE monthly_workbook_locks SET expires_at = ?, updated_at = ? WHERE report_month = ? AND emp_id = ? AND session_token = ? AND lock_token = ? AND expires_at > ?')
    .run(expires, nowIso, month, req.user.emp_id, req.token, token, nowIso);
  if (!result.changes) return bad(res, 'Your editing access expired or was released. Reload the workbook to continue.', 423);
  res.json({ ok: true, expiresAt: expires });
});
app.post('/api/monthly-workbook/:month/lock/release', auth, allow('supervisor'), (req, res) => {
  const month = str(req.params.month, 7), token = str(req.body && req.body.lockToken, 100);
  if (!token) return bad(res, 'Editing lock token is required.', 423);
  const result = db.prepare('DELETE FROM monthly_workbook_locks WHERE report_month = ? AND emp_id = ? AND session_token = ? AND lock_token = ?')
    .run(month, req.user.emp_id, req.token, token);
  res.json({ ok: true, released: !!result.changes });
});
app.get('/api/monthly-workbook/:month', auth, allow('supervisor', 'depthead', 'pm'), async (req, res) => {
  const month = str(req.params.month, 7), template = dailyTemplate(month);
  if (!template) return bad(res, 'Monthly workbook not found.', 404);
  const p = path.join(UPLOAD_DIR, path.basename(template.stored_name));
  if (!fs.existsSync(p)) return bad(res, 'Monthly workbook file is missing.', 404);
  try {
    const updatedAt = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
    const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(p);
    recalculateProductionWorkbook(wb);
    const main = wb.getWorksheet('Sheet1'), summary = wb.getWorksheet(template.month_name);
    if (!main || !summary) return bad(res, 'The saved workbook is missing Sheet1 or its monthly analysis sheet.', 422);
    const pendingChanges = db.prepare("SELECT id, cell_address AS address, old_value AS oldValue, new_value AS newValue, by_id AS byId, by_name AS byName, dept, site, status, created_at AS createdAt, decision_note AS decisionNote FROM monthly_cell_changes WHERE report_month=? AND (status IN ('pending','pending_pm') OR (status='returned' AND by_id=?)) ORDER BY created_at DESC LIMIT 500").all(month,req.user.emp_id);
    // Attach the pending lock to each Sheet1 cell in the server response itself.
    // The browser must not rely only on a separate list to decide whether a cell is editable.
    const pendingByAddress = new Map(pendingChanges.filter(x=>x.status==='pending').map(x=>[String(x.address).toUpperCase(),x]));
    res.json({ month, monthName: template.month_name, updatedAt, pendingChanges,
      sheets: [workbookGrid(main, true, pendingByAddress), workbookGrid(summary, false)] });
  } catch (e) { console.error('Workbook read failed:', e); return bad(res, 'Could not open this monthly workbook.'); }
});
app.post('/api/monthly-workbook/:month/cells', auth, allow('supervisor'), async (req, res) => {
  const month = str(req.params.month, 7), template = dailyTemplate(month), edits = req.body && req.body.edits;
  if (!template) return bad(res, 'Monthly workbook not found.', 404);
  const lockToken = str(req.body && req.body.lockToken, 100), nowIso = new Date().toISOString();
  const lock = db.prepare('SELECT emp_id, lock_token, session_token, expires_at FROM monthly_workbook_locks WHERE report_month = ?').get(month);
  if (!lockToken || !lock || lock.emp_id !== req.user.emp_id || lock.session_token !== req.token || lock.lock_token !== lockToken || lock.expires_at <= nowIso) return bad(res, 'This workbook is currently locked by another supervisor or your editing access expired. Reload to view the latest version.', 423);
  if (!Array.isArray(edits) || !edits.length || edits.length > 500) return bad(res, 'Submit between 1 and 500 cell changes.');
  const assignedSites = siteNames(req.user);
  if (assignedSites.length !== 1 || !req.user.dept) return bad(res, 'Your supervisor account must have exactly one assigned site and a department before submitting cell changes.', 403);
  const p = path.join(UPLOAD_DIR, path.basename(template.stored_name));
  if (!fs.existsSync(p)) return bad(res, 'Monthly workbook file is missing.', 404);
  try {
    const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(p);
    const ws = wb.getWorksheet('Sheet1');
    if (!ws) return bad(res, 'Sheet1 is missing.', 422);
    const seen = new Set();
    const insert = db.prepare(`INSERT INTO monthly_cell_changes(id,report_month,sheet_name,cell_address,old_value,new_value,by_id,by_name,dept,site,status,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,'pending',?)`);
    db.exec('BEGIN IMMEDIATE');
    try {
      const stillOwner = db.prepare('SELECT 1 FROM monthly_workbook_locks WHERE report_month=? AND emp_id=? AND session_token=? AND lock_token=? AND expires_at>?').get(month,req.user.emp_id,req.token,lockToken,new Date().toISOString());
      if (!stillOwner) throw new Error('Editing access expired before the changes could be submitted.');
      for (const edit of edits) {
        const address = str(edit.address, 8).toUpperCase();
        if (!/^[A-Z]{1,3}[1-9][0-9]{0,4}$/.test(address) || seen.has(address)) throw new Error('Invalid or duplicate cell address in this submission.');
        seen.add(address);
        const cell = ws.getCell(address);
        if (cell.value && typeof cell.value === 'object' && cell.value.formula) throw new Error('Formula cells cannot be changed.');
        if (cell.type === ExcelJS.ValueType.Date) throw new Error('Date cells cannot be changed.');
        let value = edit.value;
        if (!(value === null || value === '' || (typeof value === 'number' && Number.isFinite(value)) || (typeof value === 'string' && value.length <= 500)))
          throw new Error('Cell values must be text, numbers, or blank (maximum 500 characters).');
        if (db.prepare("SELECT 1 FROM monthly_cell_changes WHERE report_month=? AND sheet_name='Sheet1' AND cell_address=? AND status='pending'").get(month,address))
          throw new Error(`Cell ${address} already has a pending change. Wait for its Department Head to decide.`);
        const serialize = v => JSON.stringify(v === '' ? null : v);
        insert.run(nextId('MC'),month,'Sheet1',address,serialize(workbookCellValue(cell)),serialize(value),req.user.emp_id,req.user.name,req.user.dept,assignedSites[0],nowISO());
      }
      db.prepare('DELETE FROM monthly_workbook_locks WHERE report_month=? AND emp_id=? AND session_token=? AND lock_token=?').run(month,req.user.emp_id,req.token,lockToken);
      db.exec('COMMIT');
    } catch(e) { try { db.exec('ROLLBACK'); } catch(_){} throw e; }
    res.json({ ok:true, submitted:edits.length, lockReleased:true, message:`${edits.length} cell change(s) submitted for your Department Head's approval. The shared workbook values will update after approval.` });
  } catch (e) {
    console.error('Workbook cell submission failed:', e);
    return bad(res, e.message || 'Could not submit workbook changes.');
  }
});


/* ---------------- monthly workbook cell approvals ---------------- */
app.get('/api/monthly-approvals', auth, allow('depthead'), (req,res) => {
  const rows=db.prepare("SELECT id,report_month AS month,cell_address AS address,old_value AS oldValue,new_value AS newValue,by_id AS byId,by_name AS byName,dept,site,created_at AS createdAt FROM monthly_cell_changes WHERE status='pending' AND dept=? ORDER BY created_at").all(req.user.dept)
    .filter(x=>inScope(req.user,x.site));
  const months=db.prepare('SELECT report_month,month_name FROM monthly_templates ORDER BY report_month DESC').all();
  res.json({months,changes:rows});
});
app.post('/api/monthly-approvals/:id', auth, allow('depthead'), async (req,res) => {
  const id=str(req.params.id,80), decision=str(req.body && req.body.decision,12), note=str(req.body && req.body.note,500);
  if(!['approve','return'].includes(decision)) return bad(res,'Choose approve or return.');
  const change=db.prepare("SELECT * FROM monthly_cell_changes WHERE id=? AND status='pending'").get(id);
  if(!change) return bad(res,'This cell change is no longer pending.',404);
  if(!inScope(req.user,change.site)) return bad(res,'You can decide only changes from your assigned site.',403);
  if(decision==='return' && !note) return bad(res,'Add a reason before returning this cell change.');
  if(decision==='approve') {
    const result=db.prepare("UPDATE monthly_cell_changes SET status='pending_pm',decided_by=?,decided_name=?,decided_at=?,decision_note='' WHERE id=? AND status='pending' AND site=?")
      .run(req.user.emp_id,req.user.name,nowISO(),id,change.site);
    if(!result.changes) return bad(res,'This cell change is no longer awaiting Department Head approval.',409);
  } else {
    const result=db.prepare("UPDATE monthly_cell_changes SET status='returned',decided_by=?,decided_name=?,decided_at=?,decision_note=? WHERE id=? AND status='pending' AND site=?")
      .run(req.user.emp_id,req.user.name,nowISO(),note,id,change.site);
    if(!result.changes) return bad(res,'This cell change is no longer pending.',409);
  }
  res.json({ok:true,status:decision==='approve'?'pending_pm':'returned'});
});

/* ---------------- monthly workbook final approval by project manager ---------------- */
app.get('/api/monthly-pm-approvals', auth, allow('pm'), (req,res) => {
  const rows=db.prepare("SELECT id,report_month AS month,cell_address AS address,old_value AS oldValue,new_value AS newValue,by_id AS byId,by_name AS byName,dept,site,created_at AS createdAt,decided_name AS dhName,decided_at AS dhAt FROM monthly_cell_changes WHERE status='pending_pm' ORDER BY created_at").all()
    .filter(x=>inScope(req.user,x.site));
  const months=db.prepare('SELECT report_month,month_name FROM monthly_templates ORDER BY report_month DESC').all();
  res.json({months,changes:rows});
});
app.post('/api/monthly-pm-approvals/:id', auth, allow('pm'), async (req,res) => {
  const id=str(req.params.id,80), decision=str(req.body && req.body.decision,12), note=str(req.body && req.body.note,500);
  if(!['approve','return'].includes(decision)) return bad(res,'Choose approve or return.');
  const change=db.prepare("SELECT * FROM monthly_cell_changes WHERE id=? AND status='pending_pm'").get(id);
  if(!change) return bad(res,'This cell change is no longer awaiting Project Manager approval.',404);
  if(!inScope(req.user,change.site)) return bad(res,'You can decide only changes from your assigned site.',403);
  if(decision==='return' && !note) return bad(res,'Add a reason before returning this cell change.');
  if(decision==='return') {
    const result=db.prepare("UPDATE monthly_cell_changes SET status='returned',decided_by=?,decided_name=?,decided_at=?,decision_note=? WHERE id=? AND status='pending_pm' AND site=?")
      .run(req.user.emp_id,req.user.name,nowISO(),note,id,change.site);
    if(!result.changes) return bad(res,'This cell change is no longer pending.',409);
    return res.json({ok:true,status:'returned'});
  }
  const template=dailyTemplate(change.report_month);
  if(!template) return bad(res,'Monthly workbook not found.',404);
  const p=path.join(UPLOAD_DIR,path.basename(template.stored_name));
  if(!fs.existsSync(p)) return bad(res,'Monthly workbook file is missing.',404);
  try {
    const wb=new ExcelJS.Workbook(); await wb.xlsx.readFile(p);
    const ws=wb.getWorksheet('Sheet1'), cell=ws && ws.getCell(change.cell_address);
    if(!cell || (cell.value && typeof cell.value==='object' && cell.value.formula)) return bad(res,'The target cell is missing or is a formula cell.',409);
    cell.value=J(change.new_value,null);
    recalculateProductionWorkbook(wb);
    db.exec('BEGIN IMMEDIATE');
    try {
      const current=db.prepare("SELECT 1 FROM monthly_cell_changes WHERE id=? AND status='pending_pm' AND site=?").get(id,change.site);
      if(!current) throw new Error('This cell change was already decided by another request.');
      await wb.xlsx.writeFile(p);
      db.prepare("UPDATE monthly_cell_changes SET status='approved',decided_by=?,decided_name=?,decided_at=?,decision_note='' WHERE id=? AND status='pending_pm'")
        .run(req.user.emp_id,req.user.name,nowISO(),id);
      db.exec('COMMIT');
    } catch(e){try{db.exec('ROLLBACK');}catch(_){} throw e;}
    return res.json({ok:true,status:'approved'});
  } catch(e){console.error('Monthly workbook final approval failed:',e);return bad(res,e.message||'Could not apply the final approved cell value.',409);}
});

/* ---------------- daily production entry ---------------- */
const template=db.prepare('SELECT * FROM monthly_templates WHERE report_month = ?').get(month);
    if(!template) return bad(res,'Monthly workbook not found.',404);
    const p=path.join(UPLOAD_DIR,path.basename(template.stored_name));
    if(!fs.existsSync(p)) return bad(res,'Monthly workbook file is missing.',404);
    try {
      const wb=new ExcelJS.Workbook(); await wb.xlsx.readFile(p);
      const ws=wb.getWorksheet('Sheet1'), cell=ws && ws.getCell(change.cell_address);
      if(!cell || (cell.value && typeof cell.value==='object' && cell.value.formula)) return bad(res,'The target cell is missing or is a formula cell.',409);
      const parsed=J(change.new_value,null);
      cell.value=parsed;
      recalculateProductionWorkbook(wb);
      db.exec('BEGIN IMMEDIATE');
      try {
        const current=db.prepare("SELECT 1 FROM monthly_cell_changes WHERE id=? AND status='pending'").get(id);
        if(!current) throw new Error('This cell change was already decided by another request.');
        await wb.xlsx.writeFile(p);
        db.prepare("UPDATE monthly_cell_changes SET status='approved',decided_by=?,decided_name=?,decided_at=?,decision_note='' WHERE id=? AND status='pending'")
          .run(req.user.emp_id,req.user.name,nowISO(),id);
        db.exec('COMMIT');
      } catch(e){try{db.exec('ROLLBACK');}catch(_){} throw e;}
    } catch(e){console.error('Monthly cell approval failed:',e);return bad(res,e.message||'Could not apply the approved cell value.',409);}
  } else {
    const result=db.prepare("UPDATE monthly_cell_changes SET status='returned',decided_by=?,decided_name=?,decided_at=?,decision_note=? WHERE id=? AND status='pending' AND dept=? AND site=?")
      .run(req.user.emp_id,req.user.name,nowISO(),note,id,req.user.dept,change.site);
    if(!result.changes) return bad(res,'This cell change is no longer pending.',409);
  }
  res.json({ok:true,status:decision==='approve'?'approved':'returned'});
});

/* ---------------- daily production entry ---------------- */
const DAILY_FIELDS = [
  { row: 3, category: 'Dariba', name: 'RD Mines', unit: 'Blast' },
  { row: 6, category: 'Exploration', name: 'Surface, Zawar', unit: 'Mtr' },
  { row: 7, category: 'Exploration', name: 'UG, Zawar', unit: 'Mtr' },
  { row: 8, category: 'Exploration', name: 'UG, Kayad', unit: 'Mtr' },
  { row: 9, category: 'Exploration', name: 'Surface, RD Mines', unit: 'Mtr' },
  { row: 12, category: 'Open Cast', name: 'Thandiberi', unit: 'Tonne' },
  { row: 13, category: 'Open Cast', name: 'Amli', unit: 'Tonne' },
  { row: 14, category: 'Open Cast', name: 'Screen', unit: 'Tonne' },
  { row: 17, category: 'Bicholim Mines (GOA)', name: 'Equipment Hiring', unit: 'Amount' },
  { row: 20, category: 'Crushers', name: 'Umarda', unit: 'Tonne' },
  { row: 21, category: 'Crushers', name: 'DPR', unit: 'Tonne' },
  { row: 24, category: 'Logistics', name: 'Bulkers', unit: 'Amount' },
  { row: 25, category: 'Logistics', name: 'Trailors', unit: 'Amount' },
  { row: 28, category: 'Ore Transportation', name: 'Zawar Consolidation & Transportation', unit: 'Tonne' },
  { row: 29, category: 'Ore Transportation', name: 'Kayad Loading', unit: 'Tonne' },
  { row: 32, category: 'Kendadih', name: 'Kendadih Production', unit: 'Tonne' },
  { row: 33, category: 'Kendadih', name: 'Kendadih Development', unit: 'Mtrs' }
];
function validReportDate(month, date) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.slice(0, 7) !== month) return false;
  const d = new Date(date + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date && date <= today();
}
function dailyTemplate(month) {
  return db.prepare('SELECT * FROM monthly_templates WHERE report_month = ?').get(month);
}
app.get('/api/daily-production', auth, allow('supervisor'), (req, res) => {
  const month = str(req.query.month, 7), date = str(req.query.date, 10);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return bad(res, 'Choose a valid reporting month.');
  const template = dailyTemplate(month);
  if (!template) return bad(res, 'Upload the monthly production workbook before entering daily figures.', 404);
  if (date && !validReportDate(month, date)) return bad(res, 'Choose a valid date within this month (not in the future).');
  const entry = date ? db.prepare('SELECT * FROM daily_production_entries WHERE report_month = ? AND report_date = ?').get(month, date) : null;
  res.json({ month, monthName: template.month_name, fields: DAILY_FIELDS,
    date, values: entry ? J(entry.values_json, {}) : {}, updatedAt: entry ? entry.updated_at : null });
});
app.post('/api/daily-production', auth, allow('supervisor'), async (req, res) => {
  const month = str(req.body.month, 7), date = str(req.body.date, 10), raw = req.body.values;
  if (!validReportDate(month, date)) return bad(res, 'Choose a valid reporting date within the selected month (not in the future).');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return bad(res, 'Enter the daily figures before saving.');
  const template = dailyTemplate(month);
  if (!template) return bad(res, 'Upload the monthly production workbook before entering daily figures.', 404);
  const values = {};
  for (const field of DAILY_FIELDS) {
    const value = raw[String(field.row)];
    if (value === '' || value === null || value === undefined) { values[field.row] = null; continue; }
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return bad(res, field.name + ' must be a non-negative number or left blank.');
    values[field.row] = n;
  }
  const workbookPath = path.join(UPLOAD_DIR, path.basename(template.stored_name));
  if (!fs.existsSync(workbookPath)) return bad(res, 'The saved monthly workbook file is missing. Please upload it again.', 404);
  try {
    const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(workbookPath);
    const ws = wb.getWorksheet('Sheet1');
    const [year, monthNo] = month.split('-').map(Number), day = Number(date.slice(8, 10));
    const expectedFirst = new Date(Date.UTC(year, monthNo - 1, 1)).toISOString().slice(0, 10);
    let dateCol = null;
    ws.eachRow({ includeEmpty: false }, row => {
      if (excelDateKey(row.getCell(4).value) === expectedFirst) dateCol = 3 + day;
    });
    if (!dateCol) return bad(res, 'Could not locate the daily date column in the uploaded workbook.');
    for (const field of DAILY_FIELDS) ws.getRow(field.row).getCell(dateCol).value = values[field.row];
    recalculateProductionWorkbook(wb);
    await wb.xlsx.writeFile(workbookPath);
    const existing = db.prepare('SELECT id, created_at FROM daily_production_entries WHERE report_month = ? AND report_date = ?').get(month, date);
    const at = nowISO(), id = existing ? existing.id : nextId('DP');
    db.prepare(`INSERT INTO daily_production_entries(id,report_month,report_date,values_json,by_id,by_name,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(report_month,report_date) DO UPDATE SET
      values_json=excluded.values_json, by_id=excluded.by_id, by_name=excluded.by_name, updated_at=excluded.updated_at`)
      .run(id, month, date, JSON.stringify(values), req.user.emp_id, req.user.name, existing ? existing.created_at : at, at);
    res.json({ ok: true, month, date, updatedAt: at, message: 'Daily figures saved and monthly workbook updated.' });
  } catch (e) {
    console.error('Daily production save failed:', e);
    return bad(res, 'Could not update the monthly workbook. No success was reported; please try again.');
  }
});
app.get('/api/daily-production/:month/download', auth, allow('supervisor'), (req, res) => {
  const month = str(req.params.month, 7), template = dailyTemplate(month);
  if (!template) return bad(res, 'Monthly workbook not found.', 404);
  const p = path.join(UPLOAD_DIR, path.basename(template.stored_name));
  if (!fs.existsSync(p)) return bad(res, 'Monthly workbook file is missing.', 404);
  res.download(p, `SKK_Daily_Production_Report_${month}.xlsx`);
});

function cellVal(v) {
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10).split('-').reverse().join('-');
  if (typeof v === 'object') {
    if ('result' in v) return cellVal(v.result);
    if (v.richText) return v.richText.map(t => t.text).join('');
    if ('text' in v) return String(v.text);
    if (v.error) return String(v.error);
    return '';
  }
  return v;
}
async function readSheet(file, sheetName) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.csv') {
    const rows = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(l => l.trim()).map(l => l.split(',').map(c => { const t = c.trim().replace(/^"|"$/g, ''); return t !== '' && !isNaN(+t) ? +t : t; }));
    return rows;
  }
  if (ext !== '.xlsx') return null;   // old .xls: file is stored, preview comes from the browser check
  const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(file);
  const ws = (sheetName && wb.getWorksheet(sheetName)) || wb.worksheets[0];
  if (!ws) return [];
  const rows = [];
  ws.eachRow({ includeEmpty: false }, row => { const vals = row.values.slice(1).map(cellVal); if (vals.some(x => x !== '')) rows.push(vals); });
  return rows;
}
app.post('/api/uploads', auth, allow('supervisor'), upload.single('file'), async (req, res) => {
  const u = req.user, f = req.file;
  if (!f) return bad(res, 'Choose an Excel file (.xlsx, .xls or .csv, up to 10 MB).');
  const drop = msg => { fs.unlink(f.path, () => {}); return bad(res, msg); };
  const type = str(req.body.type, 80), site = str(req.body.site, 120);
  if (!REPORT_TYPES.includes(type)) return drop('Pick a report type.');
  if (!inScope(u, site) || site === 'All mining sites') return drop('You can only upload for your own site.');
  let rows;
  try { rows = await readSheet(f.path, str(req.body.sheet, 100)); } catch (e) { return drop('Could not read this file. Save it as .xlsx and upload again.'); }
  if (rows && rows.length < 2) return drop('The sheet has no data rows.');
  const clientRows = Math.max(0, parseInt(req.body.rows, 10) || 0);
  const cols = rows ? Math.max(...rows.map(r => r.length)) : Math.max(0, parseInt(req.body.cols, 10) || 0);
  const preview = rows ? rows.slice(0, 61) : J(req.body.preview || 'null', null);
  const stage = 'dh';
  const id = nextId('U');
  db.prepare(`INSERT INTO uploads(id,by_id,by_name,by_role,dept,type,site,report_date,shift,file_name,stored_name,rows,cols,at,stage,note,preview,log)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, u.emp_id, u.name, u.role, u.dept, type, site, str(req.body.date, 10) || today(), str(req.body.shift, 40),
    path.basename(f.originalname).slice(0, 150), path.basename(f.path), rows ? rows.length - 1 : clientRows, cols, nowISO(), stage, str(req.body.note, 300),
    JSON.stringify(preview), JSON.stringify([[u.name, ROLE_LABEL[u.role], nowISO()]]));
  res.json({ ok: true, id, stage });
});
app.get('/api/uploads/:id', auth, (req, res) => {
  const r = db.prepare('SELECT * FROM uploads WHERE id = ?').get(req.params.id);
  if (!r || !inScope(req.user, r.site) || (req.user.role === 'depthead' && r.dept !== req.user.dept && r.by_id !== req.user.emp_id)) return bad(res, 'Upload not found.', 404);
  res.json({ ...rowUpload(r), preview: J(r.preview, null) });
});
app.get('/api/uploads/:id/file', auth, (req, res) => {
  const r = db.prepare('SELECT * FROM uploads WHERE id = ?').get(req.params.id);
  if (!r || !inScope(req.user, r.site) || (req.user.role === 'depthead' && r.dept !== req.user.dept && r.by_id !== req.user.emp_id) || !r.stored_name) return bad(res, 'File not found.', 404);
  const p = path.join(UPLOAD_DIR, path.basename(r.stored_name));
  if (!fs.existsSync(p)) return bad(res, 'File not found on the server.', 404);
  res.download(p, r.file_name);
});

/* ---------------- overtime & leave ---------------- */
app.post('/api/overtime', auth, allow('supervisor', 'depthead'), (req, res) => {
  const u = req.user, b = req.body, hours = +b.hours;
  if (!str(b.emp) || !str(b.name) || !str(b.reason)) return bad(res, 'Fill employee ID, name and work done.');
  if (!(hours > 0 && hours <= 12)) return bad(res, 'Overtime hours must be between 0.5 and 12.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '') || b.date > today()) return bad(res, 'Pick a valid date (not in the future).');
  const id = nextId('OT'), stage = u.role === 'depthead' ? 'pm' : 'dh';
  const site = siteNames(u)[0] || '';
  db.prepare(`INSERT INTO overtime(id,sup_id,sup_name,site,emp,name,dept,date,hours,reason,stage,log,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, u.emp_id, u.name, site, str(b.emp, 20).toUpperCase(), str(b.name, 80), str(b.dept, 60) || u.dept, b.date, Math.round(hours * 2) / 2, str(b.reason, 300), stage,
      JSON.stringify(stage === 'pm' ? [[u.name, 'Dept Head', nowISO()]] : []), nowISO());
  res.json({ ok: true, id });
});
app.post('/api/leaves', auth, allow('supervisor', 'depthead', 'pm', 'hr'), (req, res) => {
  const u = req.user, b = req.body;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(b.to || '')) return bad(res, 'Pick both dates.');
  if (b.to < b.from) return bad(res, '"To" date is before "From" date.');
  if (!str(b.reason)) return bad(res, 'Write a short reason.');
  const id = nextId('L');
  db.prepare(`INSERT INTO leaves(id,by_id,by_name,dept,site,type,from_date,to_date,reason,cover,stage,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, u.emp_id, u.name, u.dept, siteNames(u)[0] || '', str(b.type, 40), b.from, b.to, str(b.reason, 300), str(b.cover, 80), leaveStageFor(u), nowISO());
  res.json({ ok: true, id });
});
// verify / accept / approve / return
app.post('/api/act', auth, allow('depthead', 'pm', 'hr', 'ceo'), (req, res) => {
  const u = req.user, key = ROLE_STAGE[u.role], { kind, id } = req.body, ok = !!req.body.ok;
  const table = { O: 'overtime', U: 'uploads', L: 'leaves' }[kind];
  if (!table) return bad(res, 'Unknown item.');
  const r = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(str(id, 30));
  if (!r) return bad(res, 'Item not found.', 404);
  if (kind === 'U' && !['dh','pm'].includes(u.role)) return bad(res, 'Only Department Heads and Project Managers can approve reports.');
  if (kind === 'U' && !['dh','pm'].includes(r.stage)) return bad(res, 'This report is not waiting for approval.');
  if (kind === 'L') {
    if (r.by_id === u.emp_id) return bad(res, 'You cannot approve your own leave.');
    if (r.stage !== leaveKeyOf(u)) return bad(res, r.stage === 'ceo' ? 'Only the CEO approves leave of department heads.' : 'This leave request is not waiting for you.');
  } else if (r.stage !== key) return bad(res, 'This item is not waiting for you.');
  if (!inScope(u, r.site)) return bad(res, 'This item is from another site.', 403);
  if (kind === 'U' && u.role === 'depthead' && r.dept !== u.dept) return bad(res, `Only the ${r.dept} Head can do this.`, 403);
  if (kind === 'U' && u.role === 'pm' && siteIds(u).length !== 1) return bad(res, 'Project Manager access must be assigned to exactly one site.', 403);
  if (r.stage === 'dh' && kind !== 'U' && r.dept !== u.dept) return bad(res, `Only the ${r.dept} Head can do this.`, 403);
  const stamp = [u.name, ROLE_LABEL[u.role], nowISO()];
  if (kind === 'L') {
    db.prepare('UPDATE leaves SET stage = ?, decided_by = ?, decided_at = ? WHERE id = ?').run(ok ? 'done' : 'rejected', u.name, nowISO(), r.id);
  } else {
    const log = J(r.log, []); log.push(ok ? stamp : [...stamp, 'returned', str(req.body.note, 300)]);
    const nextStage = kind === 'U' ? (ok ? (u.role === 'depthead' ? 'pm' : 'approved') : 'returned') : (ok ? NEXT_OT[key] : 'rejected');
    const nextNote = kind === 'U' ? (ok ? '' : str(req.body.note, 300) || 'Please correct and resubmit.') : r.note;
    db.prepare(`UPDATE ${table} SET stage = ?, note = ?, log = ? WHERE id = ?`).run(nextStage, nextNote, JSON.stringify(log), r.id);
  }
  res.json({ ok: true });
});

/* ---------------- challenges & responsibilities ---------------- */
const CH_CATS = ['Production', 'Equipment', 'Ore Transport', 'Manpower', 'Explosives & Blasting', 'Diesel', 'Safety', 'Permits & Statutory', 'Reporting'];
const activeUser = id => db.prepare('SELECT * FROM users WHERE emp_id = ? AND active = 1').get(id);
app.post('/api/challenges', auth, allow('pm', 'ceo'), (req, res) => {
  const u = req.user, b = req.body, title = str(b.title, 200), site = str(b.site, 120);
  if (!title) return bad(res, 'Write the challenge.');
  if (!inScope(u, site)) return bad(res, 'Pick one of your sites.');
  const cat = CH_CATS.includes(b.cat) ? b.cat : 'Production', id = nextId('C');
  if (u.role === 'pm') {
    if (!str(b.detail)) return bad(res, 'Add the details and what help is needed.');
    db.prepare(`INSERT INTO challenges(id,title,site,cat,detail,raised_by,raised_id,raised_role,at,owner,due,instruction,status,updates) VALUES(?,?,?,?,?,?,?,?,?,NULL,NULL,'','new','[]')`)
      .run(id, title, site, cat, str(b.detail, 1000), u.name, u.emp_id, 'pm', nowISO());
  } else {
    if (!activeUser(b.owner) || b.owner === u.emp_id) return bad(res, 'Pick the responsible person.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.due || '') || b.due < today()) return bad(res, 'Pick a completion date from today onwards.');
    db.prepare(`INSERT INTO challenges(id,title,site,cat,detail,raised_by,raised_id,raised_role,at,owner,due,instruction,status,updates) VALUES(?,?,?,?,'',?,?,?,?,?,?,?,'assigned','[]')`)
      .run(id, title, site, cat, u.name, u.emp_id, 'ceo', nowISO(), b.owner, b.due, str(b.instruction, 1000));
  }
  res.json({ ok: true, id });
});
app.post('/api/challenges/:id/assign', auth, allow('ceo'), (req, res) => {
  const c = db.prepare('SELECT * FROM challenges WHERE id = ?').get(req.params.id), b = req.body;
  if (!c) return bad(res, 'Challenge not found.', 404);
  if (!activeUser(b.owner) || b.owner === req.user.emp_id) return bad(res, 'Pick the responsible person.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.due || '') || b.due < today()) return bad(res, 'Pick a completion date from today onwards.');
  db.prepare("UPDATE challenges SET owner = ?, due = ?, instruction = ?, status = CASE WHEN status IN ('new','done') THEN 'assigned' ELSE status END WHERE id = ?")
    .run(b.owner, b.due, str(b.instruction, 1000) || c.detail, c.id);
  res.json({ ok: true });
});
app.post('/api/challenges/:id/update', auth, (req, res) => {
  const u = req.user, c = db.prepare('SELECT * FROM challenges WHERE id = ?').get(req.params.id);
  if (!c) return bad(res, 'Challenge not found.', 404);
  if (c.owner !== u.emp_id && u.role !== 'ceo') return bad(res, 'Only the responsible person can update this.', 403);
  const action = req.body.action, text = str(req.body.text, 500);
  const ups = J(c.updates, []);
  let status = c.status;
  if (action === 'update') { if (!text) return bad(res, 'Write an update first.'); ups.push({ at: nowISO(), by: u.name, text }); if (status === 'assigned') status = 'progress'; }
  else if (action === 'start') { ups.push({ at: nowISO(), by: u.name, text: 'Work started.' }); status = 'progress'; }
  else if (action === 'done') { ups.push({ at: nowISO(), by: u.name, text: text || 'Marked as done.' }); status = 'done'; }
  else return bad(res, 'Unknown action.');
  db.prepare('UPDATE challenges SET updates = ?, status = ? WHERE id = ?').run(JSON.stringify(ups), status, c.id);
  res.json({ ok: true });
});

/* ---------------- employee accounts (HR and CEO) ---------------- */
function cleanUser(b, isNew) {
  const o = { name: str(b.name, 80), role: b.role, title: str(b.title, 80), dept: str(b.dept, 60), reports_to: str(b.reportsTo, 120), joined: str(b.joined, 10) };
  const n = sites().length;
  o.sites = Array.isArray(b.sites) ? [...new Set(b.sites.map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < n))] : [];
  if (isNew) o.emp_id = str(b.id, 20).toUpperCase();
  return o;
}
app.get('/api/users', auth, allow('hr', 'ceo'), (req, res) => res.json(db.prepare('SELECT * FROM users ORDER BY role, emp_id').all().filter(t => t.emp_id === req.user.emp_id || canManage(req.user, t)).map(userOut)));
const outsideMySites = (mgr, list) => !isCEO(mgr) && !isHeadOfficeHR(mgr) && list.some(i => !siteIds(mgr).includes(i));
app.post('/api/users', auth, allow('hr', 'ceo'), (req, res) => {
  const o = cleanUser(req.body, true), pw = String(req.body.password || '');
  if (!/^[A-Z0-9-]{3,20}$/.test(o.emp_id)) return bad(res, 'Employee ID: 3–20 letters, numbers or dashes.');
  if (db.prepare('SELECT 1 FROM users WHERE emp_id = ?').get(o.emp_id)) return bad(res, 'This Employee ID already exists.');
  if (!o.name) return bad(res, 'Enter the name.');
  if (!ROLES.includes(o.role) || (o.role === 'ceo' && req.user.role !== 'ceo')) return bad(res, 'Pick a valid role.');
  if (!o.sites.length) return bad(res, 'Pick at least one site.');
  if (['supervisor','pm'].includes(o.role) && o.sites.length !== 1) return bad(res, `${o.role === 'pm' ? 'Project Managers' : 'Supervisors'} must be assigned to exactly one site.`);
  if (o.role === 'hr' && o.sites.length !== 1 && o.sites.length !== sites().length) return bad(res, 'HR must be assigned to one site or all sites.');
  if (o.role === 'depthead' && !o.dept) return bad(res, 'Choose a department for the Department Head.');
  if (outsideMySites(req.user, o.sites)) return bad(res, 'You can only create logins for your own site.', 403);
  if (pw.length < 8) return bad(res, 'Temporary password needs at least 8 characters.');
  db.prepare(`INSERT INTO users(emp_id,name,role,title,dept,site_ids,reports_to,joined,pass_hash,must_change,active,created_at) VALUES(?,?,?,?,?,?,?,?,?,1,1,?)`)
    .run(o.emp_id, o.name, o.role, o.title, o.dept, JSON.stringify(o.sites), o.reports_to, o.joined, bcrypt.hashSync(pw, 10), new Date().toISOString());
  res.json({ ok: true });
});
app.post('/api/users/:id', auth, allow('hr', 'ceo'), (req, res) => {
  const t = db.prepare('SELECT * FROM users WHERE emp_id = ?').get(req.params.id);
  if (!t) return bad(res, 'Employee not found.', 404);
  if (t.emp_id !== req.user.emp_id && !canManage(req.user, t)) return bad(res, 'This login belongs to another site. Ask Head Office HR.', 403);
  if ('active' in req.body) {
    if (t.emp_id === req.user.emp_id) return bad(res, 'You cannot switch off your own account.');
    db.prepare('UPDATE users SET active = ? WHERE emp_id = ?').run(req.body.active ? 1 : 0, t.emp_id);
    if (!req.body.active) db.prepare('DELETE FROM sessions WHERE emp_id = ?').run(t.emp_id);
    return res.json({ ok: true });
  }
  if ('password' in req.body) {
    const pw = String(req.body.password || '');
    if (pw.length < 8) return bad(res, 'Temporary password needs at least 8 characters.');
    db.prepare('UPDATE users SET pass_hash = ?, must_change = 1 WHERE emp_id = ?').run(bcrypt.hashSync(pw, 10), t.emp_id);
    db.prepare('DELETE FROM sessions WHERE emp_id = ?').run(t.emp_id);
    return res.json({ ok: true });
  }
  const o = cleanUser(req.body, false);
  if (!o.name || !ROLES.includes(o.role) || !o.sites.length) return bad(res, 'Name, role and at least one site are needed.');
   if (['supervisor','pm'].includes(o.role) && o.sites.length !== 1) return bad(res, `${o.role === 'pm' ? 'Project Managers' : 'Supervisors'} must be assigned to exactly one site.`);
   if (o.role === 'hr' && o.sites.length !== 1 && o.sites.length !== sites().length) return bad(res, 'HR must be assigned to one site or all sites.');
   if (o.role === 'depthead' && !o.dept) return bad(res, 'Choose a department for the Department Head.');
  if (o.role === 'ceo' && req.user.role !== 'ceo') return bad(res, 'Pick a valid role.');
  if (outsideMySites(req.user, o.sites)) return bad(res, 'You can only give access to your own site.', 403);
  if (t.emp_id === req.user.emp_id && (o.role !== t.role || JSON.stringify(o.sites) !== t.site_ids)) return bad(res, 'You cannot change your own level or sites. Ask Head Office HR or the CEO.');
  db.prepare('UPDATE users SET name=?, role=?, title=?, dept=?, site_ids=?, reports_to=?, joined=? WHERE emp_id=?')
    .run(o.name, o.role, o.title, o.dept, JSON.stringify(o.sites), o.reports_to, o.joined, t.emp_id);
  res.json({ ok: true });
});

app.use('/api', (req, res) => bad(res, 'Not found.', 404));
app.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return bad(res, 'File is over 10 MB. Split it by month and upload again.');
  console.error(err); bad(res, 'Something went wrong on the server. Try again.', 500);
});
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log(`SKK Mining Portal running at http://localhost:${PORT}${DEMO_MODE ? '  (demo mode: demo accounts shown on login page)' : ''}`));
