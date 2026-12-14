/* =========================================================
   S.K. Khetan Group — Mining Employee Portal (browser side)
   All data comes from the server (/api/...). Nothing is kept in the browser
   except the login cookie.
   ========================================================= */
'use strict';

/* ---------- state from server ---------- */
let ST = null, CFG = { demo: false };
let USERS = {}, SITES = [], SITE_TYPE = [], LINES = [], AS_OF = { day: 1, days: 30, label: '' }, TODAY = '', SD = [], TEAM = [], REPORT_TYPES = [];
const TYPE_LABEL = { UG: 'Underground mine', OC: 'Open cast mine', CR: 'Crushing plant' };
const CAT_ORDER = ['Dariba', 'Kendadih', 'Exploration', 'Open Cast', 'Bicholim Mines (GOA)', 'Crushers', 'Logistics', 'Ore Transportation'];
const ROLE_LABEL = { supervisor: 'Supervisor', depthead: 'Department Head', pm: 'Project Manager', hr: 'HR', ceo: 'CEO' };
const ROLE_STAGE = { depthead: 'dh', pm: 'pm', hr: 'hr', ceo: 'ceo' };
const DEPTS = ['Electrical', 'Mechanical', 'Mining'];

const initials = n => n.split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 3).toUpperCase();
function hydrate(d) {
  ST = d; TODAY = d.today; REPORT_TYPES = d.reportTypes;
  SITES = d.sites.map(s => s.name); SITE_TYPE = d.sites.map(s => s.type);
  AS_OF = d.production.asOf;
  LINES = d.production.lines.map(r => ({ cat: r[0], name: r[1], uom: r[2], fin: !!r[3], target: r[4], achieved: r[5], pct: r[6], avg: r[7], asking: r[8], status: r[9], site: r[10], daily: r[11],
    balance: r[4] - r[5], projected: r[5] + r[7] * (AS_OF.days - AS_OF.day), zeroDays: r[11].map((v, i) => v === 0 ? i + 1 : null).filter(Boolean) }));
  USERS = {};
  d.users.concat([d.me]).forEach(u => { USERS[u.id] = { ...u, initials: initials(u.name),
    site: u.sites.length >= SITES.length ? (u.role === 'ceo' ? 'All mining sites' : 'All sites (Head Office)') : u.sites.map(i => SITES[i]).join(', ') }; });
  SD = SITES.map(genSite);
  TEAM = Object.entries(USERS).filter(([, u]) => u.role === 'supervisor').map(([id, u]) => {
    const r = rng(hash(id)); const crew = 14 + Math.floor(r() * 26); return { id, name: u.name, dept: u.dept, sites: u.sites, area: u.title.replace(/^.*— /, ''), crew, present: crew - Math.floor(r() * 5) };
  });
}
const siteLines = i => LINES.filter(l => l.site === i);
const ceoName = () => { const c = Object.values(USERS).find(u => u.role === 'ceo'); return c ? c.name : 'CEO'; };
const ceoLabel = () => `${ceoName()} (CEO)`;
const isHO = u => u && u.role === 'hr' && u.sites.length >= SITES.length;          // Head Office HR
const mySD = () => me().sites.map(i => SD[i]).filter(Boolean);                     // only the sites on this login
const roleName = u => u.role === 'hr' ? (isHO(u) ? 'Head Office HR' : 'Site HR') : ROLE_LABEL[u.role];

/* ---------- server calls ---------- */
async function api(method, url, body, isForm) {
  const opt = { method, headers: {}, credentials: 'same-origin' };
  if (body !== undefined) { if (isForm) opt.body = body; else { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); } }
  let res;
  try { res = await fetch(url, opt); } catch (e) { throw new Error('Cannot reach the server. Check your internet connection.'); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && url !== '/api/login') { ST = null; S.uid = null; renderLogin(); throw new Error(data.error || 'Please sign in.'); }
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
async function refresh() { hydrate(await api('GET', '/api/state')); S.uid = ST.me.id; render(); }
async function doAct(fn, okMsg, after) {
  try { await fn(); if (after) after(); await refresh(); if (okMsg) toast(okMsg); } catch (e) { toast(e.message); }
}

/* ---------- navigation ---------- */
const NAV = {
  supervisor: [['dashboard', 'Dashboard'], ['records', 'Site Records'], ['daily-entry', 'Daily Production Entry'], ['upload', 'Upload Excel'], ['overtime', 'Overtime'], ['tasks', 'My Responsibilities'], ['leave', 'Apply Leave'], ['profile', 'My Profile']],
  depthead: [['dashboard', 'Dashboard'], ['approvals', 'Verify Overtime & Leave'], ['records', 'Site Records'], ['team', 'My Supervisors'], ['overtime', 'Overtime'], ['tasks', 'My Responsibilities'], ['leave', 'Apply Leave'], ['profile', 'My Profile']],
  pm: [['dashboard', 'Project Dashboard'], ['challenges', 'Challenges'], ['approvals', 'Verify Overtime'], ['records', 'Site Records'], ['tasks', 'My Responsibilities'], ['leave', 'Apply Leave'], ['profile', 'My Profile']],
  hr: [['dashboard', 'Manpower Dashboard'], ['approvals', 'Accept Overtime'], ['attendance', 'Site Attendance'], ['records', 'Site Records'], ['leaves', 'Leave Register'], ['employees', 'Employees & Logins'], ['tasks', 'My Responsibilities'], ['leave', 'Apply Leave'], ['profile', 'My Profile']],
  ceo: [['dashboard', 'Control Tower'], ['challenges', 'Challenges & Responsibilities'], ['scorecard', 'Site Scorecard'], ['records', 'Site Records'], ['sites', 'All Production Lines'], ['feed', 'Data Uploads'], ['approvals', 'Leave Approvals'], ['employees', 'Employees & Logins'], ['profile', 'My Profile']]
};
const ICON = {
  dashboard: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  leave: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2', leaves: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h8M8 17h5',
  overtime: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4', 'daily-entry': 'M4 4h16v16H4zM8 8h8M8 12h8M8 16h4',
  feed: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', approvals: 'M9 12l2 2 4-4M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  team: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3',
  employees: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M19 8v6M16 11h6',
  attendance: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 11l2 2 4-4',
  sites: 'M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  records: 'M4 4h16v16H4zM4 9h16M4 14h16M9 9v11', scorecard: 'M4 20V10M10 20V4M16 20v-7M22 20H2', challenges: 'M5 21V4M5 4h11l-2 4 2 4H5',
  tasks: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2', logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0', menu: 'M4 6h16M4 12h16M4 18h16', chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  tv: 'M3 5h18v12H3zM8 21h8M12 17v4', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', umbrella: 'M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12v7a2 2 0 0 1-4 0',
  alert: 'M12 3l10 18H2zM12 10v5M12 18h.01', pick: 'M14 4l6 6M4 20l9-9M11 7l6 6M3 21l3-1-2-2z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .3-1.5-1.5.3-2-3-1-1 2h-2l-1-2-3 1 .3 2L5.3 9.3 3.3 9l-1 3 2 1v2l-2 1 1 3 2-.3 1.5 1.5-.3 2 3 1 1-2h2l1 2 3-1-.3-2 1.5-1.5 2 .3 1-3-2-1z',
  fuel: 'M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M3 21h13M7 7h5M15 9h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3',
  blast: 'M12 2l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4'
};
const ic = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[k] || ICON.dashboard}"/></svg>`;
const LOGO = `<svg width="46" height="30" viewBox="0 0 46 30" aria-hidden="true"><path d="M0 29 L14 9 L20 17 L27 6 L46 29 Z" fill="#D22F2C"/><path d="M12 29 L27 10 L42 29 Z" fill="#FFFFFF" opacity=".92"/><path d="M27 10 L31 15 L27 14 L23 15 Z" fill="#13294B" opacity=".5"/></svg>`;
const RIDGE = `<svg class="ridge" viewBox="0 0 600 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
<path d="M0 260 L90 150 L140 190 L230 80 L300 160 L370 110 L460 200 L540 120 L600 170 L600 260Z" fill="#1D3B68"/>
<path d="M0 260 L120 190 L200 230 L300 150 L380 210 L470 160 L600 230 L600 260Z" fill="#24487D" opacity=".8"/>
<path d="M230 80 L300 160 M370 110 L460 200" stroke="#D22F2C" stroke-width="3" opacity=".8"/></svg>`;

/* ---------- utils ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtN = (v, d = 1) => v == null || isNaN(v) ? '—' : Number(v).toLocaleString('en-IN', { maximumFractionDigits: d });
function fmtINR(v) {
  if (v == null || isNaN(v)) return '—'; const a = Math.abs(v);
  if (a >= 1e7) return '₹' + (v / 1e7).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' Cr';
  if (a >= 1e5) return '₹' + (v / 1e5).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' L';
  return '₹' + v.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}
const fmtV = (v, uom, d = 1) => uom === 'Amount' ? fmtINR(v) : fmtN(v, d) + ' ' + uom;
const fmtP = (v, d = 0) => v == null || isNaN(v) ? '—' : (v * 100).toLocaleString('en-IN', { maximumFractionDigits: d }) + '%';
const stColor = s => ({ 'Behind': 'var(--bad)', 'At Risk': 'var(--warn)', 'On Track': 'var(--good)', 'Exceeding': 'var(--exc)' }[s] || 'var(--faint)');
const stPill = s => `<span class="pill ${({ 'Behind': 'bad', 'At Risk': 'warn', 'On Track': 'good', 'Exceeding': 'exc' })[s]}">${s}</span>`;
const pctCls = (v, good, warn) => v >= good ? 'good' : v >= warn ? 'warn' : 'bad';
function fmtDate(iso) { if (!iso) return '—'; const d = new Date(iso.length <= 10 ? iso + 'T00:00' : iso); return isNaN(d) ? iso : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); }
function fmtDT(iso) { const d = new Date(iso); return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) + ', ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); }
const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 864e5);
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const yesterday = () => addDays(TODAY, -1);
function stageLabel(st, dept) { return ({ dh: `With ${dept || 'Dept'} Head`, pm: 'With Project Manager', approved: 'Approved by both levels', returned: 'Returned to Supervisor', hr: 'With HR', hohr: 'With Head Office HR', ceo: 'With CEO', done: 'Done', rejected: 'Returned', saved: 'Saved' })[st]; }
function stagePill(it, kind) {
  const st = it.stage; let txt = stageLabel(st, it.dept);
  if (st === 'done') txt = kind === 'ot' || it.type === 'Overtime Sheet' ? 'Accepted by HR' : 'Approved';
  const c = { done: 'good', approved: 'good', saved: 'good', rejected: 'bad', returned: 'bad' }[st] || 'warn'; return `<span class="pill ${c}">${txt}</span>`;
}

/* ---------- module figures per site (SAMPLE until real Excel templates are mapped) ---------- */
function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
const hash = str => [...str].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7);
const SCHED = 26 * 21;
function genSite(name, i) {
  const t = SITE_TYPE[i], r = rng(hash(name));
  const base = { UG: [['Mining Operations', 90], ['Mechanical', 38], ['Electrical', 18], ['Civil', 10], ['Geology', 12], ['Safety', 6], ['HR & Admin', 8]],
    OC: [['Mining Operations', 70], ['Mechanical', 30], ['Electrical', 10], ['Civil', 12], ['Geology', 6], ['Safety', 5], ['HR & Admin', 6]],
    CR: [['Plant Operations', 35], ['Mechanical', 18], ['Electrical', 10], ['Civil', 4], ['Safety', 3], ['HR & Admin', 4]] }[t] || [['Mining Operations', 50]];
  const depts = base.map(([d, b]) => { const head = Math.round(b * (0.8 + r() * 0.4)); const leave = Math.round(head * (0.01 + r() * 0.04)); const present = Math.min(head - leave, Math.round(head * (0.8 + r() * 0.16))); return { d, head, present, leave, absent: head - present - leave }; });
  const head = depts.reduce((a, x) => a + x.head, 0), present = depts.reduce((a, x) => a + x.present, 0), leave = depts.reduce((a, x) => a + x.leave, 0);
  const trend = Array.from({ length: 14 }, () => 0.8 + r() * 0.15); trend[13] = present / head;
  const fleet = { UG: [['LHD 10T #1', 18], ['LHD 10T #2', 18], ['LHD 7T #3', 15], ['Jumbo Drill #1', 7], ['Jumbo Drill #2', 7], ['Low-profile Dump Truck #1', 14], ['Rock Breaker #1', 10]],
    OC: [['Excavator 1.9 m³ #1', 28], ['Excavator 1.9 m³ #2', 28], ['Dumper 35T #1', 16], ['Dumper 35T #2', 16], ['Dumper 35T #3', 16], ['Dozer #1', 24], ['Blast-hole Drill #1', 12]],
    CR: [['Jaw Crusher (primary)', 0], ['Cone Crusher (secondary)', 0], ['Vibrating Screen', 0], ['Wheel Loader #1', 14], ['DG Set 500 kVA', 45]] }[t] || [];
  const reasons = ['Hydraulic hose burst', 'Engine overheating', 'Tyre damage', 'Boom cylinder leak', 'Electrical fault', 'Transmission fault', 'Brake adjustment'];
  const downIdx = Math.floor(r() * fleet.length);
  const equip = fleet.map(([m, norm], k) => { const bd = Math.round(r() * r() * 120) + (k === downIdx ? 30 : 0); const avail = SCHED - bd; const work = Math.round(avail * (0.55 + r() * 0.32));
    const issued = norm ? Math.round(work * norm * (0.9 + r() * 0.28)) : 0;
    return { m, bd, avail, work, pa: avail / SCHED, ua: work / avail, down: k === downIdx, reason: bd > 20 ? reasons[Math.floor(r() * reasons.length)] : '—', norm, issued, lph: norm ? issued / work : null }; });
  const blasts = [];
  if (t !== 'CR') { const locs = t === 'UG' ? ['4L-12 Stope', '5L-03 Stope', '6L Drive face', '3L-08 Stope', '5L Crosscut'] : ['Bench 3 (RL 330)', 'Bench 4 (RL 320)', 'Bench 5 (RL 310)'];
    const firers = ['R. Meena', 'S. Rawat', 'K. Dangi', 'P. Choudhary'];
    for (let d = 26; d >= 10; d -= (t === 'UG' ? 1 : 2)) { const holes = t === 'UG' ? Math.round(28 + r() * 20) : Math.round(40 + r() * 50); const kg = Math.round(holes * (t === 'UG' ? 3.2 + r() * 1.6 : 32 + r() * 20));
      const tonnes = Math.round(kg / (t === 'UG' ? 0.38 + r() * 0.18 : 0.22 + r() * 0.08)); blasts.push({ date: `2026-10-${String(d).padStart(2, '0')}`, loc: locs[Math.floor(r() * locs.length)], holes, kg, det: holes, tonnes, pf: kg / tonnes, misfire: r() < 0.07 ? 1 : 0, firer: firers[Math.floor(r() * firers.length)] }); } }
  const pools = { UG: [['Near-miss', 'Loose rock fell near LHD at 5L-03 drawpoint; no injury', 'Scaling done, area barricaded'], ['First aid', 'Driller cut finger while changing drill bit', 'Gloves reissued, TBT on bit change'], ['Near-miss', 'Ventilation door left open at 4L', 'Door interlock repaired'], ['Property damage', 'LHD bucket hit ventilation duct at 6L', 'Duct replaced, speed limit sign put up'], ['Near-miss', 'Worker entered stope without gas test', 'Re-trained, permit check tightened']],
    OC: [['Near-miss', 'Dumper reversed without spotter at dump yard', 'Spotter posted, reverse alarm checked'], ['First aid', 'Helper slipped on wet haul road', 'Road graded, water sprinkling reduced'], ['Near-miss', 'Fly rock landed beyond 300 m danger zone', 'Blast design reviewed, stemming increased'], ['Property damage', 'Excavator bucket tooth broke during loading', 'Tooth replaced, inspection added']],
    CR: [['Near-miss', 'Conveyor guard found open during running', 'Interlock fitted on guard'], ['First aid', 'Dust in eye at primary crusher feed', 'Goggles made compulsory at feed point'], ['Near-miss', 'Loader came close to walkway', 'Walkway barricade painted and fixed']] }[t] || [];
  const nInc = 3 + Math.floor(r() * 2), incidents = [];
  for (let k = 0; k < nInc && pools.length; k++) { const p = pools[(k + Math.floor(r() * pools.length)) % pools.length]; incidents.push({ date: `2026-10-${String(25 - k * 5 - Math.floor(r() * 3)).padStart(2, '0')}`, type: p[0], desc: p[1], action: p[2], status: k === 0 ? 'Open' : 'Closed' }); }
  const safety = { lti: 40 + Math.round(r() * 360), near: 3 + Math.round(r() * 9), tbt: 50 + Math.round(r() * 28), fa: incidents.filter(x => x.type === 'First aid').length, incidents };
  const prod = siteLines(i); const prodPct = prod.length ? prod.reduce((a, l) => a + l.pct, 0) / prod.length : null;
  const fleetPA = equip.length ? equip.reduce((a, e) => a + e.avail, 0) / (SCHED * equip.length) : 0;
  const tonnesMTD = prod.filter(l => l.uom === 'Tonne').reduce((a, l) => a + l.achieved, 0);
  const diesel = equip.reduce((a, e) => a + e.issued, 0);
  return { name, i, t, depts, head, present, leave, att: present / head, trend, equip, fleetPA, blasts, safety, prod, prodPct, diesel, tonnesMTD };
}

/* ---------- local UI state ---------- */
const S = { uid: null, view: 'dashboard', ceoCat: 'All', pmLine: 0, upl: null, uplFile: null, uplSheet: 0, uplType: null, recSite: 0, recTab: 'production', tvTimer: null, busy: false, dailyData: null, dailyMonth: '', dailyDate: '', workbookLock: null, workbookLockTimer: null, workbookLockLastBeat: 0, workbookFinishedEditing: false, monthlyUploadPollTimer: null };
const me = () => USERS[S.uid];
const load = () => ST;

/* ---------- approval helpers ---------- */
function mine(it) { const u = me(), k = ROLE_STAGE[u.role]; return !!k && it.stage === k && (k !== 'dh' || it.dept === u.dept); }
// Leave approval: supervisors -> own Dept Head; Dept Heads, PMs, Head Office HR -> CEO only; Site HR -> Head Office HR
const leaveKey = u => u.role === 'ceo' ? 'ceo' : u.role === 'depthead' ? 'dh' : isHO(u) ? 'hohr' : null;
function leaveMine(l) { const u = me(), k = leaveKey(u); return !!k && l.byId !== S.uid && l.stage === k && (k !== 'dh' || l.dept === u.dept); }
function reportMine(it) { const u = me(); return (u.role === 'depthead' && it.stage === 'dh' && it.dept === u.dept) || (u.role === 'pm' && it.stage === 'pm' && u.sites.length === 1 && u.sites.includes(SITES.indexOf(it.site))); }
function queues() { const d = load(); return { ot: d.ot.filter(mine), lv: d.leaves.filter(leaveMine), up: d.uploads.filter(u => u.type === 'Overtime Sheet' && mine(u)), reports: d.uploads.filter(reportMine) }; }
function pendingCount() { const q = queues(); return q.ot.length + q.lv.length + q.up.length + q.reports.length; }
function openTasks() { return load().ch.filter(c => c.owner === S.uid && c.status !== 'done'); }

/* ---------- login ---------- */
function renderLogin() {
  clearInterval(S.tvTimer);
  $('#root').innerHTML = `
  <div class="login">
    <section class="login-brand">
      <div class="lead">
        <div style="display:flex;align-items:center;gap:12px">${LOGO}<span class="brand-name" style="font-size:1.5rem">S.K. KHETAN GROUP</span></div>
        <h1>Mining Employee Portal</h1>
        <p>Daily production, attendance, equipment, diesel, blasting and safety records for every SKK mining site, saved on the company server.</p>
      </div>
      ${RIDGE}
      <div class="facts">
        <div><b class="num">17</b><span>Management locations</span></div>
        <div><b class="num">8</b><span>Record modules</span></div>
        <div><b class="num">5</b><span>Login levels</span></div>
      </div>
    </section>
    <section class="login-form">
      <form class="login-card" id="loginForm" autocomplete="on">
        <h2>Sign in</h2>
        <p class="hint">Use your Employee ID and password.</p>
        <div class="field"><label for="lid">Employee ID</label><input class="input num" id="lid" name="username" autocomplete="username" placeholder="e.g. SUP-10482" required></div>
        <div class="field"><label for="lpw">Password</label>
          <div class="pw-wrap"><input class="input" id="lpw" name="password" type="password" autocomplete="current-password" required><button type="button" id="pwToggle">Show</button></div></div>
        <p class="err" id="lerr"></p>
        <button class="btn primary" type="submit" id="lbtn">Sign in</button>
        <p class="back-link">Forgot your password? Ask HR to reset it.</p>
        ${CFG.demo && CFG.accounts ? `<div class="demo-accts">
          <div class="t">Demo accounts · password <code class="num">${esc(CFG.password)}</code></div>
          ${CFG.accounts.map(a => `<button type="button" class="acct" data-fill="${esc(a.emp_id)}"><span><b>${esc(a.name)}</b><br><span>${esc(a.title)}</span></span><code>${esc(a.emp_id)}</code></button>`).join('')}
        </div>` : ''}
        <p class="back-link">Company website: <a href="https://skkhetangroup.com/" target="_blank" rel="noopener">skkhetangroup.com</a></p>
      </form>
    </section>
  </div>`;
  $('#pwToggle').onclick = () => { const i = $('#lpw'); i.type = i.type === 'password' ? 'text' : 'password'; $('#pwToggle').textContent = i.type === 'password' ? 'Show' : 'Hide'; };
  document.querySelectorAll('[data-fill]').forEach(b => b.onclick = () => { $('#lid').value = b.dataset.fill; $('#lpw').value = CFG.password; $('#lerr').textContent = ''; });
  $('#loginForm').onsubmit = async e => {
    e.preventDefault(); $('#lerr').textContent = ''; $('#lbtn').disabled = true;
    try {
      await api('POST', '/api/login', { id: $('#lid').value.trim(), password: $('#lpw').value });
      S.view = 'dashboard'; S.upl = null; await refresh(); S.recSite = me().sites[0] || 0; window.scrollTo(0, 0);
    } catch (err) { $('#lerr').textContent = err.message; $('#lbtn').disabled = false; }
  };
}
function renderForcedPassword() {
  $('#root').innerHTML = `<div class="forced"><form class="card" id="fpForm">
    <div style="display:flex;align-items:center;gap:10px">${LOGO}<b class="brand-name" style="color:var(--fg)">S.K. KHETAN GROUP</b></div>
    <h2>Set your own password</h2><p style="margin:0;color:var(--muted)">Welcome, ${esc(ST.me.name)}. HR gave you a temporary password. Choose a new one before you continue.</p>
    <div class="field"><label for="fpCur">Temporary password</label><input class="input" id="fpCur" type="password" autocomplete="current-password" required></div>
    <div class="field"><label for="fpNew">New password</label><input class="input" id="fpNew" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters, letters and numbers"></div>
    <div class="field"><label for="fpNew2">Type new password again</label><input class="input" id="fpNew2" type="password" autocomplete="new-password" required></div>
    <p class="err" id="fpErr"></p><button class="btn primary" type="submit">Save password</button>
    <button class="btn ghost" type="button" id="fpOut">Sign out</button></form></div>`;
  $('#fpOut').onclick = logout;
  $('#fpForm').onsubmit = async e => { e.preventDefault();
    if ($('#fpNew').value !== $('#fpNew2').value) { $('#fpErr').textContent = 'The two new passwords do not match.'; return; }
    try { await api('POST', '/api/password', { current: $('#fpCur').value, password: $('#fpNew').value }); await refresh(); toast('Password saved'); } catch (err) { $('#fpErr').textContent = err.message; } };
}
async function logout() { try { await api('POST', '/api/logout'); } catch (e) {} ST = null; S.uid = null; renderLogin(); }

/* ---------- shell ---------- */
function render() {
  if (!ST) { renderLogin(); return; }
  if (ST.me.mustChange) { renderForcedPassword(); return; }
  const u = me(), nav = NAV[u.role], pend = pendingCount(), tasks = openTasks().length, newCh = load().ch.filter(c => c.status === 'new').length;
  if (!nav.some(n => n[0] === S.view)) S.view = 'dashboard';
  const badge = k => k === 'approvals' && pend ? pend : k === 'tasks' && tasks ? tasks : k === 'challenges' && u.role === 'ceo' && newCh ? newCh : 0;
  const title = (nav.find(n => n[0] === S.view) || nav[0])[1];
  $('#root').innerHTML = `
  <div class="app">
    <aside class="side" id="side">
      <div class="brand">${LOGO}<span class="brand-name">S.K. KHETAN<br>GROUP</span></div>
      <div class="brand-tag">Mining Employee Portal</div>
      <div class="role-badge">${roleName(u)} login${u.role === 'depthead' ? ' · ' + esc(u.dept) : ''}</div>
      <nav class="nav">${nav.map(([k, l]) => `<button data-nav="${k}" class="${S.view === k ? 'on' : ''}">${ic(k)}<span>${l}</span>${badge(k) ? `<span class="count">${badge(k)}</span>` : ''}</button>`).join('')}</nav>
      <div class="side-foot"><button id="logout">${ic('logout')}<span>Sign out</span></button></div>
    </aside>
    <div class="main">
      <header class="topbar">
        <button class="menu-btn" id="menuBtn" aria-label="Open menu">${ic('menu')}</button>
        <span class="top-title">${esc(title)}</span>
        <div class="top-right">
          <span class="site-pill">${ic('sites')}${esc(u.site)}</span>
          <button class="bell" aria-label="Pending items" data-nav="${pend ? 'approvals' : 'tasks'}">${ic('bell')}${pend + tasks ? `<i>${pend + tasks}</i>` : ''}</button>
          <span class="me"><span class="avatar">${esc(u.initials)}</span><div><b>${esc(u.name)}</b><span>${esc(u.title)}</span></div></span>
        </div>
      </header>
      <main class="content" id="content">${viewHTML()}</main>
    </div>
  </div>`;
  document.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => {
    if (!NAV[u.role].some(n => n[0] === b.dataset.nav)) return;
    const nextView = b.dataset.nav;
    if (S.view === 'daily-entry' && nextView !== 'daily-entry') {
      if (S.workbookLock?.token) api('POST', `/api/monthly-workbook/${encodeURIComponent(S.workbookMonth)}/lock/release`, { lockToken: S.workbookLock.token }).catch(() => {});
      clearInterval(S.workbookLockTimer);
      S.workbookData = null; S.workbookMonth = ''; S.workbookLock = null; S.workbookFinishedEditing = false;
    }
    if (nextView === 'daily-entry') {
      clearInterval(S.workbookLockTimer);
      S.workbookData = null; S.workbookMonth = ''; S.workbookLock = null; S.workbookFinishedEditing = false;
      S.workbookMonths = []; S.workbookMonthsLoaded = false; S.workbookMonthsLoading = false;
    }
    S.view = nextView; render(); window.scrollTo(0, 0);
  });
  $('#logout').onclick = logout;
  $('#menuBtn').onclick = () => $('#side').classList.toggle('open');
  bindView();
}
function viewHTML() {
  const r = me().role, v = S.view;
  if ((v === 'upload' || v === 'daily-entry') && r !== 'supervisor') S.view = 'dashboard';
  const map = { profile: vProfile, 'daily-entry': vDailyEntry, upload: vUpload, overtime: vOvertime, leave: vLeave, approvals: vApprovals, team: vTeam, sites: vSites, feed: vFeed,
    records: vRecords, tasks: vTasks, challenges: r === 'ceo' ? vCEOChallenges : vPMChallenges, scorecard: vScorecard, attendance: vHRAttendance, leaves: vLeaveRegister, employees: vEmployees };
  if (map[v]) return map[v]();
  return { supervisor: vSupDash, depthead: vDHDash, pm: vPMDash, hr: vHRDash, ceo: vCEODash }[r]();
}

/* ---------- shared pieces ---------- */
const dataNote = () => `<div class="demo-strip">Production figures: ${esc(AS_OF.source || 'Control Tower')} (as of ${esc(AS_OF.label)}). Equipment, diesel, blasting, safety and attendance figures are sample numbers until your Excel templates are connected. Uploads, overtime, leave and challenges are live.</div>`;
function welcome(sub, extra = '') { const u = me(); return `<section class="welcome">${RIDGE}<div style="position:relative;z-index:1"><h1>Welcome, ${esc(u.name)}</h1><p>${sub}</p></div>${extra || `<div class="motto">Safe Operations<br>Sustainable Growth</div>`}</section>`; }
function stat(icon, cls, lbl, val, unit) { return `<div class="card stat"><div class="ic ${cls}">${ic(icon)}</div><div><div class="lbl">${lbl}</div><div class="val">${val}${unit !== undefined && unit !== '' ? `<small>${unit}</small>` : ''}</div></div></div>`; }
function spark(daily, color) {
  const w = 200, h = 40, vals = daily.map(v => typeof v === 'number' ? v : null), nums = vals.filter(v => v != null);
  if (nums.length < 2) return '';
  const max = Math.max(...nums, 0.0001), step = w / (vals.length - 1);
  let p = '', first = null, last = null;
  vals.forEach((v, i) => { if (v == null) return; const x = i * step, y = h - 3 - (v / max) * (h - 8); p += (first === null ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1) + ' '; if (first === null) first = x; last = [x, y]; });
  const area = p + `L${last[0].toFixed(1)},${h} L${first.toFixed(1)},${h} Z`;
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${area}" fill="${color}" opacity=".12"/><path d="${p}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${last[0]}" cy="${last[1]}" r="2.5" fill="${color}"/></svg>`;
}
function lineCard(l) {
  const c = stColor(l.status);
  return `<div class="card line-card">
    <div class="top"><div><div class="nm">${esc(l.name)}</div><div class="cat">${esc(l.cat)} · ${l.uom}</div></div>${stPill(l.status)}</div>
    <div class="big" style="color:${c}">${fmtP(l.pct, 1)}<span style="font-size:.8rem;color:var(--muted);font-family:var(--f-body);font-weight:400"> of pace</span></div>
    <div class="track"><i style="width:${Math.min(100, l.pct * 100 / 1.335)}%;background:${c}"></i><span class="tick"></span></div>
    <div class="m"><span>Achieved <b>${fmtV(l.achieved, l.uom)}</b></span><span>Target <b>${fmtV(l.target, l.uom, 0)}</b></span></div>
    ${spark(l.daily, c)}
    <div class="m"><span>Avg/day <b>${fmtV(l.avg, l.uom)}</b></span><span>Needs/day <b>${fmtV(l.asking, l.uom)}</b></span></div>
  </div>`;
}
function barsList(lines) {
  return [...lines].sort((a, b) => a.pct - b.pct).map(l => `<div class="bar-row"><span class="nm" title="${esc(l.name)}">${esc(l.name)}</span><div class="track"><i style="width:${Math.min(100, l.pct * 100 / 1.335)}%;background:${stColor(l.status)}"></i><span class="tick"></span></div><span class="pct" style="color:${stColor(l.status)}">${fmtP(l.pct)}</span></div>`).join('')
    + `<div style="font-size:.78rem;color:var(--faint);margin-top:6px">Bar = achievement vs pro-rata target to date. Grey tick = 100% (on pace).</div>`;
}
function computeAlerts(lines) {
  const a = [];
  lines.filter(l => l.pct < 0.6).sort((x, y) => x.pct - y.pct).forEach(l => a.push({ lv: 'crit', t: `${l.name} is critically behind at ${fmtP(l.pct)} of pace`, d: `Averaging ${fmtV(l.avg, l.uom)}/day; needs ${fmtV(l.asking, l.uom)}/day for the rest of the month.` }));
  lines.filter(l => l.zeroDays.includes(AS_OF.day)).forEach(l => a.push({ lv: 'warn', t: `${l.name} reported zero on day ${AS_OF.day}`, d: `Confirm whether this was a real stoppage or a missing entry.` }));
  lines.filter(l => l.zeroDays.length >= 3 && l.pct >= 0.6).forEach(l => a.push({ lv: 'warn', t: `${l.name} had ${l.zeroDays.length} zero-output days`, d: `Days: ${l.zeroDays.join(', ')}. Check equipment or permit downtime.` }));
  lines.filter(l => l.status === 'Exceeding').forEach(l => a.push({ lv: 'info', t: `${l.name} is running at ${fmtP(l.pct)} of pace`, d: `Well ahead of plan. Verify the entries before treating it as a win.` }));
  return a;
}
function alertsHTML(list, max = 6) { if (!list.length) return `<div class="empty">No alerts.</div>`; return `<div class="alerts">${list.slice(0, max).map(a => `<div class="alert ${a.lv}"><span class="ic">${a.lv === 'crit' ? '!' : a.lv === 'warn' ? '▲' : 'i'}</span><div><b>${esc(a.t)}</b><span>${esc(a.d)}</span></div></div>`).join('')}</div>`; }
function uploadsTable(rows, opts = {}) {
  if (!rows.length) return `<div class="empty">No uploads yet.</div>`;
  return `<div class="tbl-wrap"><table><thead><tr><th>ID</th>${opts.by ? '<th>Uploaded by</th>' : ''}<th>Report</th><th>Site</th><th>File</th><th class="r">Rows</th><th>Uploaded</th><th>Status</th><th></th></tr></thead><tbody>
  ${rows.map(u => `<tr><td class="num">${u.id}</td>${opts.by ? `<td>${esc(u.by)}</td>` : ''}<td>${esc(u.type)}</td><td>${esc(u.site)}</td><td class="num" style="font-size:.8rem">${esc(u.file)}</td><td class="r num">${u.rows}</td><td>${fmtDT(u.at)}</td><td>${stagePill(u)}</td>
  <td><button class="btn sm" data-view-upload="${u.id}">View</button>${opts.act && (opts.reportAct ? reportMine(u) : mine(u)) ? ` <button class="btn sm good" data-approve="U:${u.id}">${me().role === 'pm' ? 'Final approve' : 'Approve'}</button> <button class="btn sm" data-reject="U:${u.id}">Return</button>` : ''}</td></tr>`).join('')}
  </tbody></table></div>`;
}

/* ---------- responsibilities ---------- */
function dueInfo(c) {
  if (!c.due) return { txt: 'No deadline yet', cls: 'grey' }; const n = daysBetween(TODAY, c.due);
  if (c.status === 'done') return { txt: 'Completed', cls: 'good' };
  if (n < 0) return { txt: `Overdue by ${-n} day${n === -1 ? '' : 's'}`, cls: 'bad' }; if (n === 0) return { txt: 'Due today', cls: 'bad' }; if (n <= 3) return { txt: `${n} day${n === 1 ? '' : 's'} left`, cls: 'warn' }; return { txt: `${n} days left`, cls: 'blue' };
}
const CH_STATUS = { new: ['Waiting for CEO', 'warn'], assigned: ['Assigned', 'blue'], progress: ['In progress', 'warn'], done: ['Done', 'good'] };
const chPill = c => `<span class="pill ${CH_STATUS[c.status][1]}">${CH_STATUS[c.status][0]}</span>`;
const uName = id => USERS[id] ? USERS[id].name : id || '—';
function respCards(list, withActions) {
  if (!list.length) return `<div class="empty">Nothing assigned to you right now.</div>`;
  return `<div class="resp-list">${list.map(c => { const di = dueInfo(c); return `<div class="resp ${di.cls}">
    <div class="resp-top"><span class="resp-kick">This work is your responsibility</span>${chPill(c)}</div>
    <h3>${esc(c.title)}</h3>
    <div class="resp-meta"><span>${ic('sites')}${esc(c.site)}</span><span>${ic('cal')}Complete by <b>${fmtDate(c.due)}</b></span><span class="pill ${di.cls}">${di.txt}</span><span>Set by ${esc(ceoLabel())}${c.raisedRole === 'pm' ? ', raised by ' + esc(c.raisedBy) : ''}</span></div>
    ${c.instruction ? `<p class="resp-ins">${esc(c.instruction)}</p>` : ''}
    ${c.updates.length ? `<div class="resp-upd">Last update (${fmtDT(c.updates[c.updates.length - 1].at)}): ${esc(c.updates[c.updates.length - 1].text)}</div>` : ''}
    ${withActions && c.status !== 'done' ? `<div class="resp-act"><input class="input" id="upd-${c.id}" placeholder="Write a progress update"><button class="btn sm" data-ch-update="${c.id}">Post update</button>${c.status === 'assigned' ? `<button class="btn sm primary" data-ch-start="${c.id}">Start work</button>` : ''}<button class="btn sm good" data-ch-done="${c.id}">Mark done</button></div>` : ''}
  </div>`; }).join('')}</div>`;
}
function respBlock() { const t = openTasks(); if (!t.length) return ''; return `<div class="card"><div class="card-h"><h3>${ic('tasks')}Your responsibilities from ${esc(ceoLabel())}</h3><button class="btn sm" data-nav="tasks">Open</button></div>${respCards(t.slice(0, 2), false)}</div>`; }

/* ---------- SUPERVISOR ---------- */
function attendanceChart() {
  const data = [['August 2026', 22, 4], ['September 2026', 23, 3], ['October 2026', 24, 2]];
  const W = 560, H = 250, pl = 34, pb = 34, pt = 14, max = 30, sy = v => pt + (H - pt - pb) * (1 - v / max), gw = (W - pl - 10) / 3;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Attendance last 3 months">`;
  [0, 5, 10, 15, 20, 25, 30].forEach(v => { s += `<line x1="${pl}" x2="${W - 10}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--line)" stroke-dasharray="${v ? '3 4' : ''}"/><text class="ax" x="${pl - 8}" y="${sy(v) + 4}" text-anchor="end">${v}</text>`; });
  data.forEach((d, i) => { const cx = pl + gw * i + gw / 2, bw = Math.min(54, gw * .3);
    s += `<rect x="${cx - bw - 4}" y="${sy(d[1])}" width="${bw}" height="${sy(0) - sy(d[1])}" rx="4" fill="var(--blue)"/><text class="vl" x="${cx - bw / 2 - 4}" y="${sy(d[1]) - 6}" text-anchor="middle">${d[1]}</text>`;
    s += `<rect x="${cx + 4}" y="${sy(d[2])}" width="${bw}" height="${sy(0) - sy(d[2])}" rx="4" fill="var(--good)"/><text class="vl" x="${cx + 4 + bw / 2}" y="${sy(d[2]) - 6}" text-anchor="middle">${d[2]}</text>`;
    s += `<text class="lb" x="${cx}" y="${H - 10}" text-anchor="middle">${d[0]}</text>`; });
  return `<div class="chart">${s}</svg><div class="legend"><span><i style="background:var(--blue)"></i>Present</span><span><i style="background:var(--good)"></i>Leave</span><span style="color:var(--faint)">Sample until attendance sheets are connected</span></div></div>`;
}
const DAILY_MODULES = [['Daily Production Report', 'pick'], ['Attendance Sheet', 'attendance'], ['Equipment Hours & Breakdowns', 'gear'], ['Diesel (HSD) Consumption', 'fuel'], ['Blasting & Explosives Register', 'blast'], ['Safety: Incidents / Near-miss / Toolbox Talk', 'shield']];
function todayChecklist(byId) {
  const d = load(); return `<div class="check-grid">${DAILY_MODULES.map(([t, i]) => { const u = d.uploads.find(x => x.byId === byId && x.type === t && x.at.startsWith(TODAY));
    return `<button class="check-item ${u ? 'ok' : ''}" ${byId === S.uid ? `data-upl-type="${esc(t)}"` : 'disabled'}>${ic(i)}<span><b>${esc(t.split(':')[0].replace(' & Explosives', ''))}</b><small>${u ? 'Uploaded ' + fmtDT(u.at).split(', ')[1] : 'Not uploaded today'}</small></span></button>`; }).join('')}</div>`;
}
function vSupDash() {
  const d = load(), u = me(), ot = d.ot.filter(x => x.sup === S.uid), si = u.sites[0] || 0, s = SD[si];
  const done = DAILY_MODULES.filter(([t]) => d.uploads.some(x => x.byId === S.uid && x.type === t && x.at.startsWith(TODAY))).length;
  const team = TEAM.find(t => t.id === S.uid) || { crew: 0, present: 0 };
  return `${welcome("Your crew, today's site reports and site progress.")}
  ${dataNote()}
  ${respBlock()}
  <div class="grid g4">
    ${stat('attendance', team.present / team.crew < .9 ? 'w' : 'g', 'My crew present today', `${team.present}/${team.crew}`, fmtP(team.present / team.crew))}
    ${stat('upload', done === 6 ? 'g' : done ? 'w' : 'r', "Today's reports uploaded", `${done}/6`, '')}
    ${stat('overtime', '', 'Overtime entered (all)', fmtN(ot.reduce((a, x) => a + x.hours, 0)), 'hrs')}
    ${stat('tasks', openTasks().length ? 'w' : 'g', 'Open responsibilities', openTasks().length, '')}
  </div>
  <div class="card"><div class="card-h"><h3>${ic('upload')}Today's reports — ${fmtDate(TODAY)}</h3><span class="sub">Tap a report to upload its Excel</span></div>${todayChecklist(S.uid)}</div>
  <div class="grid g-main">
    <div class="card"><div class="card-h"><h3>${ic('chart')}Attendance Overview</h3><span class="sub">Last 3 months</span></div>${attendanceChart()}</div>
    <div class="card"><div class="card-h"><h3>${ic('profile')}Supervisor Details</h3></div>
      <div class="kv"><div>Supervisor ID</div><div class="num">${S.uid}</div><div>Designation</div><div>${esc(u.title)}</div><div>Department</div><div>${esc(u.dept)}</div><div>Site location</div><div>${esc(u.site)}</div><div>Reporting to</div><div>${esc(u.reportsTo)}</div><div>Joining date</div><div>${fmtDate(u.joined)}</div></div></div>
  </div>
  ${s.prod.length ? `<div class="card"><div class="card-h"><h3>${ic('sites')}${esc(s.name)} production progress</h3><span class="sub">Month-to-date, as of ${esc(AS_OF.label)}</span></div><div class="grid g3">${s.prod.map(lineCard).join('')}</div></div>` : ''}
  <div class="card"><div class="card-h"><h3>${ic('overtime')}Recent overtime</h3><button class="btn sm" data-nav="overtime">Add overtime</button></div>${otTable(ot.slice(0, 8))}</div>`;
}

/* ---------- OVERTIME ---------- */
function otSteps(x) {
  const order = ['dh', 'pm', 'hr', 'done'], idx = order.indexOf(x.stage);
  const names = [`${x.dept} Head`, 'Project Manager', 'HR'];
  return `<div class="steps">${names.map((n, i) => `<span class="${x.stage === 'rejected' ? '' : idx > i || x.stage === 'done' ? 'done' : idx === i ? 'now' : ''}">${esc(n)}</span>`).join('→')}</div>`;
}
function otTable(rows, act) {
  if (!rows.length) return `<div class="empty">No overtime entries.</div>`;
  return `<div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Employee</th><th>Department</th><th>Date</th><th class="r">Hours</th><th>Work done</th><th>Entered by</th><th>Verification</th><th>Status</th>${act ? '<th></th>' : ''}</tr></thead><tbody>
  ${rows.map(x => `<tr><td class="num">${x.id}</td><td><b>${esc(x.name)}</b><br><span class="num" style="font-size:.78rem;color:var(--faint)">${esc(x.emp)}</span></td><td>${esc(x.dept)}</td><td>${fmtDate(x.date)}</td><td class="r num">${Number(x.hours).toFixed(1)}</td><td class="wrap">${esc(x.reason)}</td><td>${esc(x.supName)}</td><td>${otSteps(x)}</td><td>${stagePill(x, 'ot')}</td>
  ${act ? `<td>${mine(x) ? `<button class="btn sm good" data-approve="O:${x.id}">${me().role === 'hr' ? 'Accept' : 'Verify'}</button> <button class="btn sm" data-reject="O:${x.id}">Return</button>` : ''}</td>` : ''}</tr>`).join('')}
  </tbody></table></div>`;
}
function vOvertime() {
  const d = load(), ot = d.ot.filter(x => x.sup === S.uid), u = me();
  return `<div class="card"><div class="card-h"><h3>${ic('overtime')}Enter overtime</h3><span class="sub">Hours are recorded for manpower records only (no extra payment)</span></div>
  <div class="steps" style="margin-bottom:14px">Verification route: <span>Supervisor enters</span>→<span>Department Head verifies</span>→<span>Project Manager verifies</span>→<span>HR accepts</span></div>
  <form id="otForm" class="form-grid">
    <div class="field"><label for="otEmp">Employee ID</label><input class="input num" id="otEmp" placeholder="EMP00140" required maxlength="20"></div>
    <div class="field"><label for="otName">Employee name</label><input class="input" id="otName" required maxlength="80"></div>
    <div class="field"><label for="otDept">Department</label><select class="input" id="otDept">${DEPTS.map(x => `<option ${x === u.dept ? 'selected' : ''} ${u.role === 'depthead' && x !== u.dept ? 'disabled' : ''}>${x}</option>`).join('')}</select></div>
    <div class="field"><label for="otDate">Date</label><input class="input" id="otDate" type="date" value="${TODAY}" max="${TODAY}" required></div>
    <div class="field"><label for="otHrs">Overtime hours</label><input class="input num" id="otHrs" type="number" step="0.5" min="0.5" max="12" required></div>
    <div class="field"><label for="otReason">Work done</label><input class="input" id="otReason" placeholder="e.g. Ore pass blockage clearing at 3L" required maxlength="300"></div>
    <div class="actions full"><button class="btn primary" type="submit">Send for verification</button><span style="font-size:.85rem;color:var(--muted);align-self:center">Many entries? Upload an <button type="button" class="linkish" data-upl-type="Overtime Sheet">Overtime Sheet</button> instead.</span></div>
  </form></div>
  <div class="card"><div class="card-h"><h3>Overtime I entered</h3><span class="sub num">${fmtN(ot.reduce((a, x) => a + x.hours, 0))} hrs total</span></div>${otTable(ot)}</div>`;
}

/* ---------- LEAVE ---------- */
function vLeave() {
  const d = load(), my = d.leaves.filter(l => l.byId === S.uid);
  const approver = { supervisor: `${me().dept} Head at your site`, depthead: ceoLabel(), pm: ceoLabel(), hr: isHO(me()) ? ceoLabel() : 'Head Office HR' }[me().role];
  return `<div class="card"><div class="card-h"><h3>${ic('leave')}Apply for leave</h3><span class="sub">Goes only to ${esc(approver)} for approval. HR can see it.</span></div>
  <form id="lvForm" class="form-grid">
    <div class="field"><label for="lvType">Leave type</label><select class="input" id="lvType"><option>Casual Leave</option><option>Earned Leave</option><option>Sick Leave</option><option>Compensatory Off</option></select></div>
    <div class="field"><label for="lvCover">Shift cover arranged with</label><input class="input" id="lvCover" placeholder="Name of person covering your shift" maxlength="80"></div>
    <div class="field"><label for="lvFrom">From</label><input class="input" id="lvFrom" type="date" value="${TODAY}" required></div>
    <div class="field"><label for="lvTo">To</label><input class="input" id="lvTo" type="date" value="${TODAY}" required></div>
    <div class="field full"><label for="lvReason">Reason</label><textarea class="input" id="lvReason" rows="2" required placeholder="Short reason" maxlength="300"></textarea></div>
    <p class="err full" id="lvErr"></p>
    <div class="actions full"><button class="btn primary" type="submit">Submit leave request</button></div>
  </form></div>
  <div class="card"><div class="card-h"><h3>My leave requests</h3></div>${leaveTable(my)}</div>`;
}
function leaveTable(rows, act) {
  if (!rows.length) return `<div class="empty">No leave requests.</div>`;
  return `<div class="tbl-wrap"><table><thead><tr><th>ID</th>${act !== undefined ? '<th>Employee</th><th>Department</th>' : ''}<th>Type</th><th>From</th><th>To</th><th class="r">Days</th><th>Reason</th><th>Status</th>${act ? '<th></th>' : ''}</tr></thead><tbody>
  ${rows.map(l => `<tr><td class="num">${l.id}</td>${act !== undefined ? `<td>${esc(l.by)}</td><td>${esc(l.dept)}</td>` : ''}<td>${esc(l.type)}</td><td>${fmtDate(l.from)}</td><td>${fmtDate(l.to)}</td><td class="r num">${daysBetween(l.from, l.to) + 1}</td><td class="wrap">${esc(l.reason)}</td><td>${stagePill(l)}</td>${act ? `<td>${leaveMine(l) ? `<button class="btn sm good" data-approve="L:${l.id}">Approve</button> <button class="btn sm" data-reject="L:${l.id}">Reject</button>` : ''}</td>` : ''}</tr>`).join('')}
  </tbody></table></div>`;
}
function vLeaveRegister() {
  const d = load(); const onLeave = d.leaves.filter(l => l.stage === 'done' && l.from <= TODAY && l.to >= TODAY);
  return `<div class="grid g3">${stat('leaves', '', 'Leave requests', d.leaves.length, '')}${stat('leaves', 'w', 'Waiting for approval', d.leaves.filter(l => !['done', 'rejected'].includes(l.stage)).length, '')}${stat('umbrella', 'g', 'On approved leave today', onLeave.length, '')}</div>
  <div class="card"><div class="card-h"><h3>${ic('leaves')}Leave register — ${isHO(me()) ? 'all sites' : esc(me().site)}</h3><span class="sub">Approved by each person's reporting manager</span></div>${leaveTable(d.leaves, false)}</div>`;
}


/* ---------- MONTHLY WORKBOOK SPREADSHEET ---------- */
function vDailyEntry() {
  const data = S.workbookData, month = S.workbookMonth || '', lock = S.workbookLock || { locked: false, canEdit: false };
  if (!data) return `<div class="card"><div class="card-h"><h3>Monthly Production Workbook</h3><span class="sub">Edit the original Sheet1 grid</span></div>
    <div class="field"><label for="workbookMonth">Uploaded workbook</label><select class="input" id="workbookMonth"><option value="">Choose a month</option>${(S.workbookMonths || []).map(x => `<option value="${esc(x.report_month)}" ${x.report_month===month?'selected':''}>${esc(x.month_name)} ${esc(x.report_month.slice(0,4))}</option>`).join('')}</select></div>
    <div class="actions" style="margin-top:12px"><button class="btn primary" id="workbookLoad" ${(S.workbookMonths||[]).length?'':'disabled'}>Open workbook</button></div>
    <div class="sub" id="workbookMessage" style="margin-top:10px">${(S.workbookMonths||[]).length?'Select an uploaded monthly workbook.':'Upload a monthly production workbook first from Upload Excel.'}</div></div>`;
  const sheet = data.sheets[S.workbookTab || 0];
  const colLetter = n => { let s=''; while(n){let r=(n-1)%26;s=String.fromCharCode(65+r)+s;n=Math.floor((n-1)/26);}return s; };
  const colIndex = letters => [...letters].reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0)-1;
  const mergeStarts = new Map(), mergeCovered = new Set();
  (sheet.merges || []).forEach(range => {
    const m=range.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/); if(!m) return;
    const c1=colIndex(m[1]), r1=Number(m[2])-1, c2=colIndex(m[3]), r2=Number(m[4])-1;
    mergeStarts.set(r1+','+c1,{colSpan:c2-c1+1,rowSpan:r2-r1+1});
    for(let r=r1;r<=r2;r++) for(let c=c1;c<=c2;c++) if(r!==r1||c!==c1) mergeCovered.add(r+','+c);
  });
  const rowNumWidth = 42;
  const stickyLeft = [rowNumWidth, rowNumWidth + (sheet.widths?.[0] || 220), rowNumWidth + (sheet.widths?.[0] || 220) + (sheet.widths?.[1] || 110)];
  const cellCss = (cell, ri, ci) => {
    const st = cell.style || {}, parts = [], fill = st.fill || '';
    if (fill) parts.push('background:'+fill);
    // Keep original Sheet1 fills and choose contrasting text for dark versus pale cells.
    const fh=fill.match(/#([0-9a-f]{6})/i); let sheet1Text='#263445'; if(fh){const n=parseInt(fh[1],16),r=n>>16,g=(n>>8)&255,b=n&255,lum=(0.2126*r+0.7152*g+0.0722*b)/255; sheet1Text=lum<0.48?'#FFFFFF':'#263445';}
    parts.push('color:'+(sheet.name==='Sheet1' ? sheet1Text : (st.fontColor || '#263445')));
    if (st.bold) parts.push('font-weight:700');
    if (st.italic) parts.push('font-style:italic');
    if (st.fontSize) parts.push('font-size:'+Math.min(18,st.fontSize)+'px');
    if (st.horizontal) parts.push('text-align:'+st.horizontal);
    if (st.vertical) parts.push('vertical-align:'+st.vertical);
    if (st.wrap) parts.push('white-space:normal');
    if (st.border) for (const side of ['top','right','bottom','left']) {
      const edge=st.border[side]; if(edge) { const widths={hair:1,thin:1,dotted:1,dashed:1,medium:1.25,thick:1.5,double:1.5}; const style=edge.style==='dotted'?'dotted':edge.style==='dashed'?'dashed':'solid'; parts.push('border-'+side+':'+(widths[edge.style]||1)+'px '+style+' '+(edge.color||'#AAB7C4')); }
    }
    if (sheet.name === 'September') {
      // Calm, high-contrast analysis palette: pale blue headers, white body, dark text.
      if (ri === 3 && ci === 1) parts.push('background:#FFFFFF;color:#C00000;font-weight:700;text-align:center;vertical-align:middle');
      if (ri === 4) parts.push('background:#DCE6F1;color:#24364B;font-weight:700');
      if (ci === 1 && ri >= 4) parts.push('font-weight:700;background:#D9EAF7;color:#24415B;text-align:center;vertical-align:middle');
      if (ci === 4 && ri >= 5) parts.push('background:#FCE699;color:#263445');
      if (ri === 4 && ci === 1) parts.push('background:#D9EAF7;color:#24415B;font-weight:700;text-align:center');
      if (ci === 7 && ri >= 5) {
        const vv=cell.value, n=vv&&typeof vv==='object'?vv.value:vv, p=typeof n==='number'?Math.max(0,Math.min(1,n)):null;
        if(p!==null){ const bg=p<0.2?'#B91C1C':p<0.4?'#F4B4B4':p<0.6?'#FFFFFF':p<0.8?'#B7E1C1':'#23834A'; const fg=p<0.2||p>=0.8?'#FFFFFF':p<0.4?'#7F1D1D':p>=0.6?'#14532D':'#263445'; parts.push('background:'+bg+';color:'+fg+';font-weight:600'); }
      }
      if (typeof cell.value === 'string' && /^(Total|Balance)$/i.test(cell.value.trim())) parts.push('font-weight:700;background:#F4B183;color:#263445');
      if (typeof cell.value === 'string' && /Monthly\s*Target/i.test(cell.value)) parts.push('font-weight:700;color:#24364B');
      if (typeof cell.value === 'string' && /\b\d{1,2}(st|nd|rd|th)\b.*20\d{2}/i.test(cell.value)) parts.push('font-weight:700;background:#E8EFF7;color:#24364B');
    }
    if (sheet.name === 'Sheet1' && ci >= 3 && typeof cell.value === 'string' && /^2026-09-\d{2}$/.test(cell.value)) parts.push('font-weight:700;background:#A8D08D;color:#263445');
    if (sheet.name === 'Sheet1' && typeof cell.value === 'string' && /^(Total|Balance)$/i.test(cell.value.trim())) parts.push('font-weight:700;background:#F4B183;color:#263445');
    return parts.join(';');
  };
  const lockMessage = lock.canEdit
    ? '<div class="route-note" style="border-left:4px solid #23834A">You have editing access on this device. Other supervisors and other devices using your login can view only.</div>'
    : lock.locked
      ? '<div class="route-note" style="border-left:4px solid #D97706">'+(lock.sameUserOtherDevice ? 'Your account is already editing this workbook on another device. Close editing there before taking control here.' : 'Currently being edited by <b>'+esc(lock.owner || 'another supervisor')+'</b>. You can view the workbook, but editing is temporarily disabled.')+'</div>'
      : '<div class="route-note">This workbook is currently available as read-only. Select “Start editing” to take the editing lock.</div>';
  return `<div class="card workbook-card"><div class="card-h"><h3>${esc(data.monthName)} Production Workbook</h3><span class="sub">One shared workbook for all sites · one editor at a time</span></div>
    ${lockMessage}
    <div class="chips" style="margin-bottom:12px">${data.sheets.map((x,i)=>`<button class="chip ${i===(S.workbookTab||0)?'on':''}" data-workbook-tab="${i}">${esc(x.name)} ${i===1?'(Read only)':''}</button>`).join('')}</div>
    <div class="route-note">${sheet.name==='Sheet1'?'Columns A, B and C stay fixed while you scroll across the daily columns. Formula and date cells are locked.':'The monthly analysis is linked to Sheet1 and is read-only.'}</div>
    <div class="workbook-scroll" style="max-height:70vh;margin-top:12px"><table class="workbook-table"><tbody>
    ${sheet.rows.map((row,ri)=>`<tr style="height:${sheet.name==='September' && row.every(x=>x.value===''||x.value==null) ? 9 : (sheet.rowHeights?.[ri] || 22)}px"><th class="workbook-rownum">${ri+1}</th>${row.map((cell,ci)=>{
      if (mergeCovered.has(ri+','+ci)) return '';
      const merge=mergeStarts.get(ri+','+ci);
      const v=cell.value, formula=v&&typeof v==='object'&&v.formula, raw=formula?(v.value??''):v, value=(typeof raw==='number' ? (sheet.name==='September' ? (ci===7 ? Math.round(Math.max(0,Math.min(1,raw))*100)+'%' : String(Math.round(raw))) : (ci===33||ci===34 ? raw.toFixed(2) : raw)) : raw), pending=cell.pendingChange||(data.pendingChanges||[]).find(x=>String(x.address).toUpperCase()===String(cell.address).toUpperCase()&&x.status==='pending'), returned=(data.pendingChanges||[]).find(x=>String(x.address).toUpperCase()===String(cell.address).toUpperCase()&&x.status==='returned'), editable=sheet.name==='Sheet1'&&cell.editable&&!!lock.canEdit&&!pending;
      const width=sheet.widths?.[ci] || 110, span=merge?.colSpan||1, rowspan=merge?.rowSpan||1, totalWidth=Array.from({length:span},(_,n)=>sheet.widths?.[ci+n]||110).reduce((x,y)=>x+y,0), sticky=sheet.name==='Sheet1'&&ci<3;
      const left=sticky?stickyLeft[ci]:0, zIndex=sticky?String(6-ci):'1';
      const style=`width:${totalWidth}px;min-width:${totalWidth}px;max-width:${totalWidth}px;${sticky?'position:sticky;left:'+left+'px;z-index:'+zIndex+';':''}${cellCss(cell,ri,ci)}`;
      const inputStyle=`width:100%;height:100%;box-sizing:border-box;border:0;padding:6px 8px;background:transparent;color:inherit;font:inherit;text-align:inherit;white-space:inherit;`;
      return `<td class="workbook-cell ${sticky?'workbook-sticky':''}" ${merge?`colspan="${merge.colSpan}" rowspan="${merge.rowSpan}"`:''} style="${style}"><input ${editable?'data-workbook-cell="'+cell.address+'" data-original="'+esc(value??'')+'"':''} ${editable?'':'disabled'} aria-label="${colLetter(ci+1)}${ri+1}" value="${esc(value??'')}" title="${formula?'Formula: '+v.formula:pending?'Pending approval by '+pending.byName+' ('+pending.site+')':returned?'Returned by Department Head: '+(returned.decisionNote||'Please correct and resubmit.'):''}" style="${inputStyle}"></td>`;
    }).join('')}</tr>`).join('')}
    </tbody></table></div>
    <div class="actions" style="margin-top:14px"><button class="btn" id="workbookBack">Choose another workbook</button>${sheet.name==='Sheet1'&&lock.canEdit?'<button class="btn primary" id="workbookSave">Save changes &amp; release editing</button><button class="btn" id="workbookFinish">Finish editing</button>':(sheet.name==='Sheet1'&&!lock.locked?'<button class="btn primary" id="workbookEdit">Start editing</button>':'')}<a class="btn sm" href="/api/daily-production/${encodeURIComponent(data.month)}/download">Download workbook</a></div>
    <div class="sub" id="workbookMessage" style="margin-top:10px" aria-live="polite"></div></div>`;
}
async function loadMonthlyWorkbook() {
  const month = $('#workbookMonth')?.value || S.workbookMonth;
  if (!month) return;
  S.workbookMonth = month;
  S.workbookFinishedEditing = false;
  try {
    const lock = await api('POST', `/api/monthly-workbook/${encodeURIComponent(month)}/lock/acquire`, {});
    S.workbookLock = lock.acquired ? { locked: true, owner: lock.owner, expiresAt: lock.expiresAt, isMine: true, canEdit: true, token: lock.token } : { locked: !!lock.locked, owner: lock.owner, expiresAt: lock.expiresAt, isMine: false, sameUserOtherDevice: !!lock.sameUserOtherDevice, canEdit: false };
    S.workbookData = await api('GET', `/api/monthly-workbook/${encodeURIComponent(month)}`);
    S.workbookTab = 0;
    render();
    startWorkbookLockPolling();
  } catch(e) {
    if (e.message && /workbook not found|monthly workbook/i.test(e.message)) {
      S.workbookData = null; S.workbookLock = null; S.workbookMonth = ''; S.workbookFinishedEditing = false;
      clearInterval(S.workbookLockTimer);
      try { S.workbookMonths = await api('GET','/api/monthly-templates'); S.workbookMonthsLoaded = true; } catch (_) {}
      render();
      toast('That monthly workbook is no longer available. Upload a workbook before opening Daily Production Entry.');
      return;
    }
    const m=$('#workbookMessage'); if(m)m.textContent=e.message; else toast(e.message);
  }
}
function startWorkbookLockPolling() {
  clearInterval(S.workbookLockTimer);
  S.workbookLockTimer = setInterval(refreshWorkbookLock, 5000);
}
async function refreshWorkbookLock() {
  if (S.view !== 'daily-entry' || !S.workbookData || !S.workbookMonth) return;
  const month = S.workbookMonth, url = `/api/monthly-workbook/${encodeURIComponent(month)}`;
  try {
    if (S.workbookLock?.token && Date.now() - S.workbookLockLastBeat > 15000) {
      await api('POST', url + '/lock/heartbeat', { lockToken: S.workbookLock.token });
      S.workbookLockLastBeat = Date.now();
    }
    let status = await api('GET', url + '/lock');
    // Viewers poll the workbook revision as well as the lock. This refreshes their
    // visible cells as soon as another supervisor saves, without a manual reload.
    if (!S.workbookLock?.token) {
      const latestWorkbook = await api('GET', url);
      if (latestWorkbook.updatedAt !== S.workbookData.updatedAt || JSON.stringify(latestWorkbook.pendingChanges||[]) !== JSON.stringify(S.workbookData.pendingChanges||[])) {
        S.workbookData = latestWorkbook;
        render();
      }
    }
    if (S.workbookLock?.token && !status.isMine) {
      S.workbookLock = { ...status, canEdit: false };
      S.workbookLock.token = null;
      S.workbookFinishedEditing = true;
      S.workbookData = await api('GET', url);
      render();
      return;
    }
    if (!S.workbookLock?.token && !S.workbookFinishedEditing && !status.locked) {
      const acquired = await api('POST', url + '/lock/acquire', {});
      if (acquired.acquired) {
        S.workbookLock = { locked: true, owner: acquired.owner, expiresAt: acquired.expiresAt, isMine: true, canEdit: true, token: acquired.token };
        S.workbookLockLastBeat = Date.now();
        S.workbookData = await api('GET', url);
        render();
        return;
      }
      status = acquired;
    }
    const previous = S.workbookLock || {};
    const next = { ...status, canEdit: !!S.workbookLock?.token && !!status.isMine, token: S.workbookLock?.token || null };
    if (previous.owner !== next.owner || previous.locked !== next.locked || previous.canEdit !== next.canEdit) {
      S.workbookLock = next;
      render();
    } else S.workbookLock = next;
  } catch(e) {
    if (e.message && /monthly workbook not found|workbook file is missing/i.test(e.message)) {
      clearInterval(S.workbookLockTimer);
      S.workbookData = null; S.workbookMonth = ''; S.workbookLock = null; S.workbookFinishedEditing = false;
      try { S.workbookMonths = await api('GET','/api/monthly-templates'); S.workbookMonthsLoaded = true; } catch (_) { S.workbookMonths = []; }
      render();
      toast('The workbook is no longer available. The page has been returned to the upload selection.');
    } else if (e.message && /editing access expired|released/i.test(e.message)) {
      S.workbookLock = { locked: false, canEdit: false, owner: null };
      S.workbookFinishedEditing = false;
      try { S.workbookData = await api('GET', url); render(); } catch (_) {}
    }
  }
}
async function acquireWorkbookEditing() {
  if (!S.workbookMonth) return;
  S.workbookFinishedEditing = false;
  const url = `/api/monthly-workbook/${encodeURIComponent(S.workbookMonth)}`;
  try {
    const result = await api('POST', url + '/lock/acquire', {});
    S.workbookLock = result.acquired
      ? { locked: true, owner: result.owner, expiresAt: result.expiresAt, isMine: true, canEdit: true, token: result.token }
      : { locked: !!result.locked, owner: result.owner, expiresAt: result.expiresAt, isMine: false, sameUserOtherDevice: !!result.sameUserOtherDevice, canEdit: false };
    if (result.acquired) { S.workbookLockLastBeat = Date.now(); S.workbookData = await api('GET', url); }
    render();
  } catch(e) { toast(e.message); }
}
async function releaseWorkbookEditing(confirmDiscard = false) {
  if (!S.workbookLock?.token) return;
  if (confirmDiscard && !confirm('Finish editing and release the lock? Any unsaved cell changes will be discarded.')) return;
  const token = S.workbookLock.token, url = `/api/monthly-workbook/${encodeURIComponent(S.workbookMonth)}`;
  try {
    await api('POST', url + '/lock/release', { lockToken: token });
    S.workbookLock = { locked: false, canEdit: false, owner: null };
    S.workbookFinishedEditing = true;
    S.workbookData = await api('GET', url);
    render();
    const m=$('#workbookMessage'); if(m)m.textContent='Editing access released. Another supervisor can now edit the shared workbook.';
  } catch(e) { toast(e.message); }
}
/* ---------- UPLOAD ---------- */
function vUpload() {
  const u = me(), U = S.upl, type = (U && U.type) || S.uplType || REPORT_TYPES[0];
  const monthlySection = u.role === 'supervisor' ? `<div class="card">
    <div class="card-h"><h3>${ic('upload')}Monthly Production Workbook</h3><span class="sub">Upload once at the beginning of each reporting month</span></div>
    <div class="form-grid">
      
      <div class="field"><label for="monthlyFile">SKK Daily Production Report (.xlsx)</label><input class="input" id="monthlyFile" type="file" accept=".xlsx" required></div>
    </div>
    <div class="route-note">The server checks sheet order, summary headings and every daily date header before saving. Only one workbook is allowed per month.</div>
    <div class="actions" style="margin-top:12px"><button class="btn primary" id="monthlySubmit">Validate and upload monthly workbook</button></div>
      <div id="monthlyLockMessage" class="route-note" style="margin-top:10px" aria-live="polite">Checking upload availability…</div>
    <div id="monthlyMessage" class="sub" style="margin-top:10px" aria-live="polite"></div><div id="monthlyHistory" class="sub" style="margin-top:8px"></div>
  </div>` : '';
  const isOT = type === 'Overtime Sheet';
  let body = '';
  if (U) {
    const sh = U.sheets[S.uplSheet] || U.sheets[0];
    body = `<div class="card"><div class="card-h"><h3>${ic('feed')}Check before saving</h3><button class="btn sm ghost" id="uplClear">Choose another file</button></div>
      <div class="file-info"><span>File <b>${esc(U.file)}</b></span><span>Sheets <b>${U.sheets.length}</b></span><span>Rows <b>${sh.total}</b></span><span>Columns <b>${sh.cols}</b></span></div>
      ${U.sheets.length > 1 ? `<div class="chips" style="margin-top:12px">${U.sheets.map((s, i) => `<button class="chip ${i === S.uplSheet ? 'on' : ''}" data-sheet="${i}">${esc(s.name)}</button>`).join('')}</div>` : ''}
      <div class="checks" style="margin:14px 0">${sh.checks.map(c => `<div><span class="pill ${c[0]}">${c[0] === 'good' ? 'OK' : c[0] === 'warn' ? 'Check' : 'Fix'}</span><span>${esc(c[1])}</span></div>`).join('')}</div>
      <div class="sheet-prev">${sheetTable(sh.rows)}</div>
      ${sh.total > sh.rows.length ? `<div style="font-size:.8rem;color:var(--faint);margin-top:6px">Showing first ${sh.rows.length - 1} data rows of ${sh.total - 1}.</div>` : ''}
      <div class="field" style="margin-top:14px"><label for="uplNote">Remarks (optional)</label><input class="input" id="uplNote" maxlength="300" placeholder="e.g. Day shift LHD-02 breakdown 3 hrs"></div>
      <div class="actions" style="margin-top:14px"><button class="btn primary" id="uplSubmit">${isOT ? 'Send for verification' : 'Save to server'}</button></div>
    </div>`;
  }
  return `${monthlySection}<div class="card"><div class="card-h"><h3>${ic('upload')}Upload Excel</h3><span class="sub">Saved on the server with your Employee ID, site and date</span></div>
    <div class="form-grid">
      <div class="field"><label for="uplType">Report type</label><select class="input" id="uplType">${REPORT_TYPES.map(t => `<option ${t === type ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="field"><label for="uplSite">Site</label><select class="input" id="uplSite">${u.sites.map(i => `<option ${U && U.site === SITES[i] ? 'selected' : ''}>${esc(SITES[i])}</option>`).join('')}</select></div>
      <div class="field"><label for="uplDate">Report date</label><input class="input" id="uplDate" type="date" value="${(U && U.date) || TODAY}" max="${TODAY}"></div>
      <div class="field"><label for="uplShift">Shift</label><select class="input" id="uplShift">${['All shifts (A/B/C)', 'A — 06:00–14:00', 'B — 14:00–22:00', 'C — 22:00–06:00'].map(x => `<option ${U && U.shift === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
    </div>
    <div class="route-note">${isOT ? 'Overtime Sheets go for verification: Department Head → Project Manager → HR accepts.' : 'Saved straight away. Your Department Head, Project Manager, HR and CEO see it immediately. No approval needed.'}</div>
    ${U ? '' : `<label class="drop" id="drop" for="uplFile" style="margin-top:14px">${ic('upload')}<b>Drop your Excel file here, or tap to choose</b><span>.xlsx, .xls or .csv · up to 10 MB</span><input type="file" id="uplFile" accept=".xlsx,.xls,.csv" hidden></label>
    ${CFG.demo ? `<div class="actions" style="margin-top:12px;justify-content:center"><button class="btn sm" id="uplSample">No file handy? Make a sample file for this report type</button></div>` : ''}`}
  </div>${body}`;
}
function sheetTable(rows) {
  if (!rows || !rows.length) return `<div class="empty">This sheet is empty.</div>`;
  const cols = Math.max(...rows.map(r => r.length)), head = rows[0];
  return `<table><thead><tr><th>#</th>${Array.from({ length: cols }, (_, i) => `<th>${esc(head[i] ?? '')}</th>`).join('')}</tr></thead><tbody>
  ${rows.slice(1).map((r, ri) => `<tr><td>${ri + 2}</td>${Array.from({ length: cols }, (_, i) => { const v = r[i]; const n = typeof v === 'number'; return `<td class="${n ? 'r num' : ''}" style="${v === '' || v == null ? 'background:var(--warn-soft)' : ''}">${esc(n ? fmtN(v, 2) : v)}</td>`; }).join('')}</tr>`).join('')}
  </tbody></table>`;
}
function analyseSheet(name, aoa) {
  const rows = aoa.filter(r => r.some(c => c !== '' && c != null));
  const total = rows.length, cols = rows.length ? Math.max(...rows.map(r => r.length)) : 0, checks = [];
  if (!total) { checks.push(['bad', 'Sheet has no data.']); return { name, rows: [], total: 0, cols: 0, checks }; }
  const head = rows[0];
  const headerOk = head.filter(h => typeof h === 'string' && h.trim()).length >= Math.min(cols, 2);
  checks.push(headerOk ? ['good', `Header row found: ${head.filter(Boolean).slice(0, 5).join(', ')}${head.length > 5 ? '…' : ''}`] : ['warn', 'First row does not look like column headings.']);
  if (total < 2) checks.push(['bad', 'Sheet has headings but no data rows.']);
  let empty = 0, neg = 0, dup = 0; const seen = new Set();
  rows.slice(1).forEach(r => { for (let i = 0; i < cols; i++) { const v = r[i]; if (v === '' || v == null) empty++; else if (typeof v === 'number' && v < 0) neg++; } const k = JSON.stringify(r); if (seen.has(k)) dup++; seen.add(k); });
  checks.push(['good', `${total - 1} data rows, ${cols} columns.`]);
  checks.push(empty ? ['warn', `${empty} empty cell${empty > 1 ? 's' : ''} (highlighted). Fill them, or leave blank only if not yet reported.`] : ['good', 'No empty cells.']);
  if (neg) checks.push(['bad', `${neg} negative value${neg > 1 ? 's' : ''} found. Quantities and hours cannot be negative.`]);
  if (dup) checks.push(['warn', `${dup} duplicate row${dup > 1 ? 's' : ''}.`]);
  return { name, rows: rows.slice(0, 121), total, cols, checks };
}
function sampleSheet(type) {
  const r = rng(hash(type) + 3), s = SD[me().sites[0] || 0];
  if (type === 'Attendance Sheet') { const rows = [['Emp ID', 'Name', 'Department', 'Shift', 'In time', 'Out time', 'Status']]; const names = ['Ramesh Kumar', 'Naresh Patel', 'Vikram Singh', 'Amit Verma', 'Rohit Yadav', 'Sanjay Gupta', 'Mahesh Rawat', 'Gopal Meena', 'Dinesh Sharma', 'Bhanu Pratap', 'Laxman Gameti', 'Kailash Dangi'];
    names.forEach((n, i) => { const ab = r() < .12; rows.push([`EMP00${123 + i}`, n, ['Mining Operations', 'Mechanical', 'Electrical', 'Civil'][i % 4], ['A', 'B', 'C'][i % 3], ab ? '-' : '06:0' + Math.floor(r() * 9), ab ? '-' : '14:0' + Math.floor(r() * 9), ab ? 'Absent' : 'Present']); }); return rows; }
  if (type === 'Overtime Sheet') { const rows = [['Emp ID', 'Name', 'Department', 'Date', 'OT Hours', 'Work done']]; [['EMP00123', 'Ramesh Kumar', 'Mining Operations', 'Stope 4L-12 mucking'], ['EMP00131', 'Rohit Yadav', 'Mining Operations', 'Ore pass clearing 3L'], ['EMP00135', 'Sanjay Gupta', 'Mechanical', 'Jumbo boom repair']].forEach(x => rows.push([x[0], x[1], x[2], TODAY.split('-').reverse().join('-'), Math.round((2 + r() * 4) * 2) / 2, x[3]])); return rows; }
  if (type === 'Equipment Hours & Breakdowns') return [['Machine', 'Shift', 'Opening HMR', 'Closing HMR', 'Working hrs', 'Breakdown hrs', 'Breakdown reason'], ...s.equip.map(e => { const o = Math.round(4000 + r() * 6000); const w = Math.round((14 + r() * 5) * 10) / 10; return [e.m, 'A/B/C', o, Math.round((o + w) * 10) / 10, w, e.down ? 6 : 0, e.down ? e.reason : '-']; })];
  if (type === 'Diesel (HSD) Consumption') return [['Date', 'Machine', 'HMR', 'HSD issued (L)', 'Issued by'], ...s.equip.filter(e => e.norm).map(e => [TODAY.split('-').reverse().join('-'), e.m, Math.round(4000 + r() * 6000), Math.round(e.norm * (16 + r() * 4)), 'Store — B. Lal'])];
  if (type === 'Blasting & Explosives Register') return [['Date', 'Location', 'Holes', 'Explosive (kg)', 'Detonators', 'Tonnes blasted', 'Powder factor (kg/T)', 'Misfire', 'Shotfirer'], ...s.blasts.slice(0, 6).map(b => [b.date.split('-').reverse().join('-'), b.loc, b.holes, b.kg, b.det, b.tonnes, Math.round(b.pf * 100) / 100, b.misfire ? 'Yes' : 'No', b.firer])];
  if (type.startsWith('Safety')) return [['Date', 'Type', 'Location', 'Description', 'Action taken', 'Status'], ...s.safety.incidents.map(x => [x.date.split('-').reverse().join('-'), x.type, s.name.split(',')[0], x.desc, x.action, x.status])];
  const faces = ['Stope 4L-12', 'Stope 5L-03', 'Dev 6L Drive', 'Stope 3L-08'], rows = [['Date', 'Shift', 'Face / Stope', 'Ore Hoisted (T)', 'Development (m)', 'Blasts', 'LHD Hours', 'Remarks']];
  ['A', 'B', 'C'].forEach(sh => { const brk = r() < .2; rows.push([TODAY.split('-').reverse().join('-'), sh, faces[Math.floor(r() * 4)], brk ? 0 : Math.round(1200 + r() * 700), Math.round((r() * 3.2) * 10) / 10, brk ? 0 : Math.round(r() * 2), Math.round((brk ? 2 : 5 + r() * 2.5) * 10) / 10, brk ? 'LHD breakdown' : '-']); });
  return rows;
}
function keepForm() { return { type: $('#uplType').value, site: $('#uplSite').value, date: $('#uplDate').value, shift: $('#uplShift').value }; }
function handleWorkbook(file, sheets) { S.upl = { file: file.name, sheets, ...keepForm() }; S.uplFile = file; S.uplSheet = 0; render(); }
function readFile(f) {
  if (!f) return;
  if (!/\.(xlsx|xls|csv)$/i.test(f.name)) { toast('Choose an Excel file: .xlsx, .xls or .csv'); return; }
  if (f.size > 10 * 1024 * 1024) { toast('File is over 10 MB. Split it by month and upload again.'); return; }
  if (typeof XLSX === 'undefined') { toast('Excel reader did not load. Check your internet connection and reload.'); return; }
  const r = new FileReader();
  r.onload = e => { try {
    const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array', cellDates: true });
    const sheets = wb.SheetNames.map(n => analyseSheet(n, XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: true }).map(row => row.map(c => c instanceof Date ? c.toLocaleDateString('en-IN') : c))));
    handleWorkbook(f, sheets);
  } catch (err) { toast('Could not read this file. Save it as .xlsx and try again.'); } };
  r.readAsArrayBuffer(f);
}
async function submitUpload() {
  const U = S.upl, sh = U.sheets[S.uplSheet] || U.sheets[0];
  if (sh.checks.some(x => x[0] === 'bad')) { toast('Fix the items marked "Fix" in your Excel, then upload again.'); return; }
  const fd = new FormData();
  fd.append('file', S.uplFile, U.file);
  const f = keepForm(); Object.entries(f).forEach(([k, v]) => fd.append(k, v));
  fd.append('note', ($('#uplNote') || {}).value || ''); fd.append('sheet', sh.name);
  fd.append('rows', sh.total - 1); fd.append('cols', sh.cols); fd.append('preview', JSON.stringify(sh.rows.slice(0, 61)));
  $('#uplSubmit').disabled = true; $('#uplSubmit').textContent = 'Uploading…';
  try {
    const res = await api('POST', '/api/uploads', fd, true);
    S.upl = null; S.uplFile = null; S.uplType = null; S.view = 'dashboard';
    await refresh(); window.scrollTo(0, 0);
    toast(res.stage === 'saved' ? `${res.id} saved to server` : `${res.id} sent for verification`);
  } catch (e) { toast(e.message); const b = $('#uplSubmit'); if (b) { b.disabled = false; b.textContent = 'Try again'; } }
}

/* ---------- APPROVALS ---------- */
function vApprovals() {
  const q = queues(), r = me().role, d = load();
  const verb = r === 'hr' ? 'accept' : 'verify';
  if (r === 'ceo') return `<div class="route-note">Only you approve leave of heads of department: Department Heads, Project Managers and Head Office HR. Supervisor leave is approved by their own Department Head.</div>
    <div class="card"><div class="card-h"><h3>${ic('leave')}Leave requests from heads of department</h3></div>${leaveTable(q.lv, true)}</div>
    <div class="card"><div class="card-h"><h3>All leave decided</h3></div>${leaveTable(d.leaves.filter(l => l.stage === 'done' || l.stage === 'rejected').slice(0, 30), false)}</div>`;
  return `<div class="grid g3">${stat('overtime', q.ot.length ? 'w' : 'g', `Overtime entries to ${verb}`, q.ot.length, q.ot.length ? fmtN(q.ot.reduce((a, x) => a + x.hours, 0)) + ' hrs' : '')}${stat('upload', q.up.length ? 'w' : 'g', `Overtime sheets to ${verb}`, q.up.length, '')}${stat('leave', q.lv.length ? 'w' : 'g', 'Leave requests', q.lv.length, '')}</div>
  <div class="route-note">Only overtime needs verification: ${r === 'depthead' ? `you verify overtime for <b>${esc(me().dept)}</b> staff` : r === 'pm' ? 'you verify after the Department Head' : 'you accept after the Department Head and Project Manager verify'}. All other Excel reports are saved without approval.</div>
  <div class="card"><div class="card-h"><h3>${ic('upload')}Excel reports waiting for your approval</h3><span class="sub">${r === 'depthead' ? 'Your department · your assigned sites' : 'All departments · your single assigned site'}</span></div>${uploadsTable(q.reports, { by: 1, act: 1, reportAct: 1 })}</div>
  ${r === 'depthead' ? '<div class="card" id="monthlyApprovalSection"><div class="card-h"><h3>Monthly Production Workbook — cell approvals</h3></div><div class="sub">Loading pending cell changes…</div></div>' : ''}
  <div class="card"><div class="card-h"><h3>${ic('overtime')}Overtime waiting for you</h3></div>${otTable(q.ot, true)}</div>
  ${q.up.length ? `<div class="card"><div class="card-h"><h3>${ic('upload')}Overtime sheets waiting for you</h3></div>${uploadsTable(q.up, { by: 1, act: 1 })}</div>` : ''}
  ${r === 'depthead' || q.lv.length || isHO(me()) ? `<div class="card"><div class="card-h"><h3>${ic('leave')}${r === 'depthead' ? `Leave requests from ${esc(me().dept)} supervisors` : 'Leave requests from Site HR'}</h3></div>${leaveTable(q.lv, true)}</div>` : ''}
  ${r === 'hr' ? `<div class="card"><div class="card-h"><h3>Overtime accepted</h3><span class="sub num">${fmtN(d.ot.filter(x => x.stage === 'done').reduce((a, x) => a + x.hours, 0))} hrs</span></div>${otTable(d.ot.filter(x => x.stage === 'done'))}</div>` : ''}`;
}


/* ---------- MONTHLY WORKBOOK APPROVALS (DEPARTMENT HEAD) ---------- */
async function loadMonthlyApprovalQueue() {
  const host=$('#monthlyApprovalSection');
  if(!host || me().role!=='depthead') return;
  try {
    const data=await api('GET','/api/monthly-approvals');
    S.monthlyApprovalQueue=data;
    const changes=data.changes||[];
    host.innerHTML=`<div class="card-h"><h3>Monthly Production Workbook — cell approvals</h3><span class="sub">${changes.length} pending cell change(s)</span></div>
      <div class="route-note">You can review changes submitted by any department's Supervisors at your assigned site. Approval sends each change to the site's Project Manager for final approval.</div>
      <div class="chips" style="margin:10px 0">${(data.months||[]).map(m=>`<button class="chip" data-monthly-view="${esc(m.report_month)}">View ${esc(m.month_name)} ${esc(m.report_month.slice(0,4))}</button>`).join('')}</div>
      ${changes.length?`<div class="tbl-wrap"><table><thead><tr><th>Month</th><th>Cell</th><th>Supervisor</th><th>Site</th><th>Department</th><th>Previous</th><th>Proposed</th><th>Submitted</th><th>Decision</th></tr></thead><tbody>
      ${changes.map(x=>{const val=v=>{try{return JSON.parse(v);}catch(_){return v;}};return `<tr><td>${esc(x.month)}</td><td><b>${esc(x.address)}</b></td><td>${esc(x.byName)}<br><span class="sub">${esc(x.byId)}</span></td><td>${esc(x.site)}</td><td>${esc(x.dept)}</td><td>${esc(val(x.oldValue)??'')}</td><td><b>${esc(val(x.newValue)??'')}</b></td><td>${fmtDT(x.createdAt)}</td><td><button class="btn sm primary" data-monthly-decision="approve:${esc(x.id)}">Approve → PM</button> <button class="btn sm" data-monthly-decision="return:${esc(x.id)}">Return</button></td></tr>`;}).join('')}
      </tbody></table></div>`:'<div class="empty">No monthly workbook cell changes are waiting for your approval.</div>'}`;
    bindMonthlyApprovalActions(host);
  } catch(e) { host.innerHTML='<div class="card-h"><h3>Monthly Production Workbook — cell approvals</h3></div><div class="err">'+esc(e.message)+'</div>'; }
}
function bindMonthlyApprovalActions(host) {
  host.querySelectorAll('[data-monthly-view]').forEach(b=>b.onclick=()=>openMonthlyApprovalWorkbook(b.dataset.monthlyView));
  host.querySelectorAll('[data-monthly-decision]').forEach(b=>b.onclick=async()=>{
    const [decision,id]=b.dataset.monthlyDecision.split(':');
    const note=decision==='return'?prompt('Reason for returning this cell change to the Supervisor:'): '';
    if(decision==='return' && (note===null || !note.trim())) return;
    b.disabled=true;
    try { await api('POST',`/api/monthly-approvals/${encodeURIComponent(id)}`,{decision,note:note||''}); await loadMonthlyApprovalQueue(); await refresh(); }
    catch(e){b.disabled=false;toast(e.message);}
  });
}
async function loadMonthlyPMApprovalQueue() {
  const host=$('#monthlyPMApprovalSection');
  if(!host || me().role!=='pm') return;
  try {
    const data=await api('GET','/api/monthly-pm-approvals');
    const changes=data.changes||[];
    host.innerHTML=`<div class="card-h"><h3>Monthly Production Workbook — final approvals</h3><span class="sub">${changes.length} change(s) awaiting your decision</span></div>
      <div class="route-note">These changes have been approved by a Department Head at your site. Your approval applies the values to the shared workbook; returning sends them back to the Supervisor.</div>
      <div class="chips" style="margin:10px 0">${(data.months||[]).map(m=>`<button class="chip" data-monthly-view="${esc(m.report_month)}">View ${esc(m.month_name)} ${esc(m.report_month.slice(0,4))}</button>`).join('')}</div>
      ${changes.length?`<div class="tbl-wrap"><table><thead><tr><th>Month</th><th>Cell</th><th>Supervisor</th><th>Department</th><th>Previous</th><th>Proposed</th><th>DH approved</th><th>Decision</th></tr></thead><tbody>
      ${changes.map(x=>{const val=v=>{try{return JSON.parse(v);}catch(_){return v;}};return `<tr><td>${esc(x.month)}</td><td><b>${esc(x.address)}</b></td><td>${esc(x.byName)}<br><span class="sub">${esc(x.byId)}</span></td><td>${esc(x.dept)}</td><td>${esc(val(x.oldValue)??'')}</td><td><b>${esc(val(x.newValue)??'')}</b></td><td>${esc(x.dhName||'Department Head')}<br><span class="sub">${fmtDT(x.dhAt)}</span></td><td><button class="btn sm primary" data-monthly-pm-decision="approve:${esc(x.id)}">Final approve</button> <button class="btn sm" data-monthly-pm-decision="return:${esc(x.id)}">Return</button></td></tr>`;}).join('')}
      </tbody></table></div>`:'<div class="empty">No monthly workbook changes are waiting for your final approval.</div>'}`;
    host.querySelectorAll('[data-monthly-view]').forEach(b=>b.onclick=()=>openMonthlyApprovalWorkbook(b.dataset.monthlyView));
    host.querySelectorAll('[data-monthly-pm-decision]').forEach(b=>b.onclick=async()=>{
      const [decision,id]=b.dataset.monthlyPmDecision.split(':');
      const note=decision==='return'?prompt('Reason for returning this cell change to the Supervisor:'):'';
      if(decision==='return' && (note===null || !note.trim())) return;
      b.disabled=true;
      try { await api('POST',`/api/monthly-pm-approvals/${encodeURIComponent(id)}`,{decision,note:note||''}); await loadMonthlyPMApprovalQueue(); await refresh(); }
      catch(e){b.disabled=false;toast(e.message);}
    });
  } catch(e) { host.innerHTML='<div class="card-h"><h3>Monthly Production Workbook — final approvals</h3></div><div class="err">'+esc(e.message)+'</div>'; }
}
async function openMonthlyApprovalWorkbook(month) {
  try {
    const data=await api('GET',`/api/monthly-workbook/${encodeURIComponent(month)}`);
    const bg=document.createElement('div');bg.className='modal-bg';
    const sheets=data.sheets||[];
    const table=sheet=>`<div class="tbl-wrap" style="max-height:65vh;overflow:auto"><table><tbody>${sheet.rows.map((row,i)=>`<tr><th>${i+1}</th>${row.map(cell=>{const pending=(data.pendingChanges||[]).find(p=>p.address===cell.address);return `<td title="${pending?'Pending approval: '+esc(pending.byName):''}" style="min-width:90px;white-space:pre-wrap;${pending?'background:#FFF0CC;border:2px solid #D97706;':''}">${esc(cell.value&&typeof cell.value==='object'?(cell.value.value??''):cell.value??'')}${pending?'<br><small>Pending · '+esc(pending.byName)+'</small>':''}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`;
    bg.innerHTML=`<div class="modal" style="max-width:95vw;width:1200px"><div class="card-h"><h3>${esc(data.monthName)} ${esc(month)} — complete workbook (read only)</h3><button class="btn sm" data-monthly-close>Close</button></div><div class="chips" style="margin:10px 0">${sheets.map((s,i)=>`<button class="chip ${i===0?'on':''}" data-monthly-sheet="${i}">${esc(s.name)}</button>`).join('')}</div><div id="monthlyWorkbookPreview">${sheets[0]?table(sheets[0]):''}</div><div class="sub" style="margin-top:8px">Highlighted cells have pending changes. Approval decisions are available in the queue.</div></div>`;
    document.body.appendChild(bg);
    bg.querySelector('[data-monthly-close]').onclick=()=>bg.remove();
    bg.querySelectorAll('[data-monthly-sheet]').forEach(b=>b.onclick=()=>{bg.querySelectorAll('[data-monthly-sheet]').forEach(x=>x.classList.toggle('on',x===b));bg.querySelector('#monthlyWorkbookPreview').innerHTML=table(sheets[+b.dataset.monthlySheet]);});
  } catch(e){toast(e.message);}
}

/* ---------- DEPT HEAD ---------- */
function teamRows(dept) {
  const d = load(), my = me().sites;
  return TEAM.filter(t => (!dept || t.dept === dept) && t.sites.some(i => my.includes(i))).map(t => { const ups = d.uploads.filter(u => u.byId === t.id); const last = ups[0];
    const today = ups.some(u => u.at.startsWith(TODAY)); const yday = ups.some(u => u.at.startsWith(yesterday()));
    return { ...t, last, rep: today ? 'Today' : yday ? 'Yesterday' : 'Missing' }; });
}
function teamTable(dept) {
  const rows = teamRows(dept); if (!rows.length) return `<div class="empty">No supervisors are linked to you yet. HR adds them under Employees & Logins.</div>`;
  return `<div class="tbl-wrap"><table><thead><tr><th>Supervisor</th><th>Area</th><th class="r">Crew present*</th><th>Latest upload</th><th>Last report</th></tr></thead><tbody>
  ${rows.map(t => `<tr><td><b>${esc(t.name)}</b><br><span class="num" style="font-size:.78rem;color:var(--faint)">${t.id}</span></td><td>${esc(t.area)}</td><td class="r num">${t.present}/${t.crew} <span style="color:${t.present / t.crew < .85 ? 'var(--bad)' : 'var(--muted)'}">(${fmtP(t.present / t.crew)})</span></td><td><span class="pill ${t.rep === 'Today' ? 'good' : t.rep === 'Yesterday' ? 'warn' : 'bad'}">${t.rep}</span></td><td>${t.last ? `${esc(t.last.type)} · ${fmtDT(t.last.at)}` : '—'}</td></tr>`).join('')}
  </tbody></table></div><div style="font-size:.78rem;color:var(--faint);margin-top:6px">* Crew numbers are sample until attendance sheets are connected. Upload status is live.</div>`;
}
function vDHDash() {
  const u = me(), s = SD[u.sites[0] || 0], dep = s.depts.find(x => x.d === u.dept) || s.depts[0], q = queues();
  const mech = u.dept === 'Mechanical' || u.dept === 'Electrical';
  const down = s.equip.filter(e => e.down);
  return `${welcome(`${esc(u.dept)} department at ${esc(u.site)}.`)}
  ${dataNote()}
  ${respBlock()}
  <div class="grid g4">
    ${stat('attendance', dep.present / dep.head < .9 ? 'w' : 'g', `${esc(u.dept)} staff present`, `${dep.present}/${dep.head}`, fmtP(dep.present / dep.head))}
    ${stat('overtime', q.ot.length ? 'w' : 'g', 'Overtime to verify', q.ot.length + q.up.length, '')}
    ${mech ? stat('gear', s.fleetPA < .85 ? 'r' : 'g', 'Fleet availability (MTD)', fmtP(s.fleetPA, 1), '') : stat('pick', s.prodPct != null && s.prodPct < .9 ? 'r' : 'g', 'Site production vs plan', fmtP(s.prodPct, 1), 'avg of lines')}
    ${mech ? stat('alert', down.length ? 'r' : 'g', 'Machines down now', down.length, '') : stat('blast', '', 'Blasts this month', s.blasts.length, '')}
  </div>
  <div class="grid g-main">
    <div class="card"><div class="card-h"><h3>${ic('team')}My supervisors today</h3><button class="btn sm" data-nav="team">See all</button></div>${teamTable(u.dept)}</div>
    <div class="card"><div class="card-h"><h3>${ic('alert')}Needs attention</h3></div>${mech ? alertsHTML(s.equip.filter(e => e.bd > 40).map(e => ({ lv: e.down ? 'crit' : 'warn', t: `${e.m}: ${e.bd} breakdown hrs this month`, d: `${e.down ? 'Down now. ' : ''}Reason: ${e.reason}. Availability ${fmtP(e.pa)}.` })), 5) : alertsHTML(computeAlerts(s.prod), 5)}</div>
  </div>
  ${mech ? `<div class="card"><div class="card-h"><h3>${ic('gear')}Equipment status — ${esc(s.name)}</h3><button class="btn sm" data-rec="equipment">Open records</button></div>${equipTable(s)}</div>`
    : s.prod.length ? `<div class="card"><div class="card-h"><h3>${ic('pick')}${esc(s.name)} production lines</h3><span class="sub">As of ${esc(AS_OF.label)}</span></div><div class="grid g3">${s.prod.map(lineCard).join('')}</div></div>` : ''}`;
}
function vTeam() {
  const u = me(); return `<div class="card"><div class="card-h"><h3>${ic('team')}My supervisors — ${esc(u.dept)}</h3><span class="sub">Report status comes from uploads in the portal</span></div>${teamTable(u.dept)}</div>
  <div class="card"><div class="card-h"><h3>Today's reports by supervisor</h3></div>${teamRows(u.dept).map(t => `<div style="margin-bottom:14px"><b>${esc(t.name)}</b> <span style="color:var(--muted);font-size:.85rem">· ${esc(t.area)}</span>${todayChecklist(t.id)}</div>`).join('') || '<div class="empty">No supervisors yet.</div>'}</div>`;
}

/* ---------- PM ---------- */
function dailyChart(l) {
  const W = 640, H = 240, pl = 56, pb = 28, pt = 16, pr = 10, vals = l.daily, req = l.target / AS_OF.days;
  const max = Math.max(...vals.filter(v => v != null), req, l.asking) * 1.15, n = vals.length, gw = (W - pl - pr) / n, sy = v => pt + (H - pt - pb) * (1 - v / max);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily output for ${esc(l.name)}">`;
  for (let i = 0; i <= 4; i++) { const v = max / 4 * i; s += `<line x1="${pl}" x2="${W - pr}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--line)"/><text class="ax" x="${pl - 6}" y="${sy(v) + 4}" text-anchor="end">${l.uom === 'Amount' ? fmtINR(v).replace('₹', '') : fmtN(v, 0)}</text>`; }
  vals.forEach((v, i) => { const x = pl + gw * i + gw * .18, w = gw * .64;
    if (v == null) s += `<text class="ax" x="${x + w / 2}" y="${sy(0) - 4}" text-anchor="middle">–</text>`;
    else s += `<rect x="${x}" y="${sy(v)}" width="${w}" height="${Math.max(0, sy(0) - sy(v))}" rx="2" fill="${v >= req ? 'var(--good)' : v === 0 ? 'var(--bad)' : 'var(--blue)'}"/>`;
    if (i % 2 === 0 || n <= 10) s += `<text class="ax" x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${i + 1}</text>`; });
  s += `<line x1="${pl}" x2="${W - pr}" y1="${sy(req)}" y2="${sy(req)}" stroke="var(--red)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  s += `<line x1="${pl}" x2="${W - pr}" y1="${sy(l.asking)}" y2="${sy(l.asking)}" stroke="var(--warn)" stroke-width="1.5" stroke-dasharray="2 3"/>`;
  return `<div class="chart">${s}</svg><div class="legend"><span><i style="background:var(--blue)"></i>Daily output</span><span><i style="background:var(--good)"></i>Met daily plan</span><span><i style="background:var(--red)"></i>Plan per day (${fmtV(req, l.uom)})</span><span><i style="background:var(--warn)"></i>Needed per day now (${fmtV(l.asking, l.uom)})</span></div></div>`;
}
function vPMDash() {
  const u = me(), lines = u.sites.flatMap(i => SD[i].prod);
  const ore = lines.filter(l => l.uom === 'Tonne'), mtr = lines.filter(l => /^Mtr/.test(l.uom));
  const oreA = ore.reduce((a, l) => a + l.achieved, 0), oreT = ore.reduce((a, l) => a + l.target, 0);
  const mA = mtr.reduce((a, l) => a + l.achieved, 0), mT = mtr.reduce((a, l) => a + l.target, 0);
  const sel = lines[S.pmLine] || lines[0], d = load(), myCh = d.ch.filter(c => c.raisedId === S.uid);
  return `${welcome(`${esc(u.site)}: production, site records, overtime and challenges.`)}
  ${dataNote()}
  ${respBlock()}
  <div class="grid g4">
    ${stat('pick', '', 'Ore moved (MTD)', fmtN(oreA, 0), `of ${fmtN(oreT, 0)} T`)}
    ${stat('chart', '', 'Metres drilled (MTD)', fmtN(mA, 0), `of ${fmtN(mT, 0)} m`)}
    ${stat('overtime', queues().ot.length ? 'w' : 'g', 'Overtime to verify', queues().ot.length, '')}
    ${stat('challenges', myCh.filter(c => c.status !== 'done').length ? 'w' : 'g', 'Open challenges', myCh.filter(c => c.status !== 'done').length, `${myCh.filter(c => c.status === 'new').length} waiting for CEO`)}
  </div>
  ${sel ? `<div class="card"><div class="card-h"><h3>${ic('chart')}Daily output vs plan</h3><div class="seg">${lines.map((l, i) => `<button data-pmline="${i}" class="${i === S.pmLine ? 'on' : ''}">${esc(l.name.replace('Exploration', 'Expl.').replace(' & Transportation', ''))}</button>`).join('')}</div></div>${dailyChart(sel)}</div>
  <div class="grid g3">${lines.map(lineCard).join('')}</div>` : ''}
  <div class="card" id="monthlyPMApprovalSection"><div class="card-h"><h3>Monthly Production Workbook — final approvals</h3><div class="sub">Loading changes approved by the Department Heads…</div></div></div>
  <div class="card"><div class="card-h"><h3>${ic('scorecard')}My sites today</h3></div>${scoreTable(u.sites.map(i => SD[i]))}</div>
  <div class="card"><div class="card-h"><h3>${ic('challenges')}My challenges</h3><button class="btn sm primary" data-nav="challenges">Raise a challenge</button></div>${chTable(myCh.slice(0, 4))}</div>`;
}

/* ---------- CHALLENGES ---------- */
const CH_CATS = ['Production', 'Equipment', 'Ore Transport', 'Manpower', 'Explosives & Blasting', 'Diesel', 'Safety', 'Permits & Statutory', 'Reporting'];
function chTable(rows) {
  if (!rows.length) return `<div class="empty">No challenges yet.</div>`;
  return `<div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Challenge</th><th>Site</th><th>Raised by</th><th>Responsible</th><th>Complete by</th><th>Status</th><th>Latest update</th></tr></thead><tbody>
  ${rows.map(c => { const di = dueInfo(c); return `<tr><td class="num">${c.id}</td><td class="wrap"><b>${esc(c.title)}</b><br><span style="font-size:.8rem;color:var(--muted)">${esc(c.cat)}</span></td><td class="wrap" style="min-width:120px">${esc(c.site)}</td><td>${esc(c.raisedBy)}</td><td class="wrap" style="min-width:140px">${c.owner ? esc(uName(c.owner)) : '<span style="color:var(--faint)">Not assigned</span>'}</td><td>${c.due ? fmtDate(c.due) + `<br><span class="pill ${di.cls}" style="margin-top:3px">${di.txt}</span>` : '—'}</td><td>${chPill(c)}</td><td class="wrap" style="font-size:.84rem">${c.updates.length ? esc(c.updates[c.updates.length - 1].text) : '—'}</td></tr>`; }).join('')}
  </tbody></table></div>`;
}
function vPMChallenges() {
  const d = load(), my = d.ch.filter(c => c.raisedId === S.uid);
  return `<div class="card"><div class="card-h"><h3>${ic('challenges')}Raise a challenge</h3><span class="sub">It appears on the CEO dashboard. The CEO sets the deadline and the responsible person.</span></div>
  <form id="chForm" class="form-grid">
    <div class="field full"><label for="chTitle">Challenge</label><input class="input" id="chTitle" required maxlength="200" placeholder="e.g. Kayad ore loading short by 1,000 T — 2 LHDs down"></div>
    <div class="field"><label for="chSite">Site</label><select class="input" id="chSite">${me().sites.map(i => `<option>${esc(SITES[i])}</option>`).join('')}</select></div>
    <div class="field"><label for="chCat">Area</label><select class="input" id="chCat">${CH_CATS.map(c => `<option>${c}</option>`).join('')}</select></div>
    <div class="field full"><label for="chDetail">Details and what help is needed</label><textarea class="input" id="chDetail" rows="3" required maxlength="1000" placeholder="What is the gap, why, and what do you need (machines, manpower, spares, permits)?"></textarea></div>
    <div class="actions full"><button class="btn primary" type="submit">Send to CEO dashboard</button></div>
  </form></div>
  <div class="card"><div class="card-h"><h3>My challenges</h3></div>${chTable(my)}</div>`;
}
function ownerOptions(val, defaultSite) {
  const owners = Object.entries(USERS).filter(([id, u]) => id !== S.uid && u.role !== 'ceo').sort((a, b) => ['pm', 'depthead', 'hr', 'supervisor'].indexOf(a[1].role) - ['pm', 'depthead', 'hr', 'supervisor'].indexOf(b[1].role));
  return owners.map(([k, u]) => `<option value="${k}" ${k === val ? 'selected' : ''}>${esc(u.name)} — ${esc(u.title)}</option>`).join('');
}
function suggestOwner(c) {
  const si = SITES.indexOf(c.site); const want = c.cat === 'Equipment' ? 'Mechanical' : c.cat === 'Manpower' ? null : 'Mining Operations';
  if (c.cat === 'Manpower') { const hr = Object.keys(USERS).find(k => USERS[k].role === 'hr'); if (hr) return hr; }
  const dh = Object.keys(USERS).find(k => USERS[k].role === 'depthead' && USERS[k].dept === want && USERS[k].sites.includes(si));
  return dh || c.raisedId;
}
function vCEOChallenges() {
  const d = load(), news = d.ch.filter(c => c.status === 'new'), open = d.ch.filter(c => c.status !== 'new' && c.status !== 'done'), done = d.ch.filter(c => c.status === 'done');
  const overdue = open.filter(c => c.due && daysBetween(TODAY, c.due) < 0).length;
  const inAWeek = addDays(TODAY, 7);
  return `<div class="grid g4">${stat('challenges', news.length ? 'w' : 'g', 'New from project managers', news.length, '')}${stat('tasks', '', 'Responsibilities open', open.length, '')}${stat('alert', overdue ? 'r' : 'g', 'Overdue', overdue, '')}${stat('approvals', 'g', 'Completed', done.length, '')}</div>
  <div class="card"><div class="card-h"><h3>${ic('challenges')}New challenges — set timeline and responsibility</h3></div>
  ${news.length ? `<div class="resp-list">${news.map(c => `<div class="resp warn"><div class="resp-top"><span class="resp-kick">Raised by ${esc(c.raisedBy)} · ${fmtDT(c.at)}</span><span class="pill grey">${esc(c.cat)}</span></div>
    <h3>${esc(c.title)}</h3><div class="resp-meta"><span>${ic('sites')}${esc(c.site)}</span></div><p class="resp-ins">${esc(c.detail)}</p>
    <div class="form-grid" style="margin-top:6px"><div class="field"><label for="ow-${c.id}">Responsible person</label><select class="input" id="ow-${c.id}">${ownerOptions(suggestOwner(c))}</select></div><div class="field"><label for="du-${c.id}">Complete by</label><input class="input" type="date" id="du-${c.id}" min="${TODAY}" value="${inAWeek}"></div>
    <div class="field full"><label for="in-${c.id}">Instruction</label><input class="input" id="in-${c.id}" maxlength="1000" placeholder="What exactly must be done"></div>
    <div class="actions full"><button class="btn red" data-ch-assign="${c.id}">Assign responsibility</button></div></div></div>`).join('')}</div>` : `<div class="empty">No new challenges. Project managers raise them from their Challenges page.</div>`}
  </div>
  <div class="card"><div class="card-h"><h3>${ic('tasks')}Set a responsibility directly</h3></div>
    <form id="ceoTaskForm" class="form-grid">
      <div class="field full"><label for="ctTitle">Work to be done</label><input class="input" id="ctTitle" required maxlength="200" placeholder="e.g. Submit November explosives indent for all UG sites"></div>
      <div class="field"><label for="ctSite">Site</label><select class="input" id="ctSite"><option>All mining sites</option>${SITES.map(s => `<option>${esc(s)}</option>`).join('')}</select></div>
      <div class="field"><label for="ctCat">Area</label><select class="input" id="ctCat">${CH_CATS.map(c => `<option>${c}</option>`).join('')}</select></div>
      <div class="field"><label for="ctOwner">Responsible person</label><select class="input" id="ctOwner">${ownerOptions()}</select></div>
      <div class="field"><label for="ctDue">Complete by</label><input class="input" type="date" id="ctDue" min="${TODAY}" value="${inAWeek}" required></div>
      <div class="field full"><label for="ctIns">Instruction</label><input class="input" id="ctIns" maxlength="1000" placeholder="Details for the responsible person"></div>
      <div class="actions full"><button class="btn primary" type="submit">Assign</button></div>
    </form></div>
  <div class="card"><div class="card-h"><h3>Responsibility tracker</h3><span class="sub">Owners update progress from their own login</span></div>${chTable([...open].sort((a, b) => (a.due || '').localeCompare(b.due || '')))}</div>
  <div class="card"><div class="card-h"><h3>Completed</h3></div>${chTable(done)}</div>`;
}
function vTasks() {
  const d = load(), mineAll = d.ch.filter(c => c.owner === S.uid);
  return `<div class="card"><div class="card-h"><h3>${ic('tasks')}My responsibilities</h3><span class="sub">Set by ${esc(ceoLabel())} with a deadline. Post updates so the CEO can see progress.</span></div>${respCards(mineAll.filter(c => c.status !== 'done'), true)}</div>
  <div class="card"><div class="card-h"><h3>Completed</h3></div>${chTable(mineAll.filter(c => c.status === 'done'))}</div>`;
}

/* ---------- SITE RECORDS ---------- */
const REC_TABS = [['production', 'Production', 'pick', 'Daily Production Report'], ['attendance', 'Attendance', 'attendance', 'Attendance Sheet'], ['equipment', 'Equipment & Breakdowns', 'gear', 'Equipment Hours & Breakdowns'], ['diesel', 'Diesel (HSD)', 'fuel', 'Diesel (HSD) Consumption'], ['blasting', 'Blasting Register', 'blast', 'Blasting & Explosives Register'], ['safety', 'Safety', 'shield', 'Safety: Incidents / Near-miss / Toolbox Talk']];
function equipTable(s) {
  if (!s.equip.length) return `<div class="empty">No machines listed for this site yet.</div>`;
  return `<div class="tbl-wrap"><table><thead><tr><th>Machine</th><th class="r">Scheduled hrs</th><th class="r">Breakdown hrs</th><th class="r">Working hrs</th><th class="r">Availability</th><th class="r">Utilisation</th><th>Last breakdown</th><th>Status</th></tr></thead><tbody>
  ${s.equip.map(e => `<tr><td><b>${esc(e.m)}</b></td><td class="r num">${SCHED}</td><td class="r num">${e.bd}</td><td class="r num">${fmtN(e.work, 0)}</td><td class="r"><span class="pill ${pctCls(e.pa, .9, .8)}">${fmtP(e.pa)}</span></td><td class="r num">${fmtP(e.ua)}</td><td>${esc(e.reason)}</td><td><span class="pill ${e.down ? 'bad' : 'good'}">${e.down ? 'Down' : 'Working'}</span></td></tr>`).join('')}
  </tbody></table></div><div style="font-size:.78rem;color:var(--faint);margin-top:6px">Availability = (scheduled − breakdown) ÷ scheduled. Utilisation = working ÷ available hours. Scheduled = 26 days × 21 h. Sample figures.</div>`;
}
function recUploads(s, type) {
  const rows = load().uploads.filter(x => x.site === s.name && x.type === type).slice(0, 10);
  return `<div class="card" style="margin-top:16px"><div class="card-h"><h3>Uploaded files — ${esc(type.split(':')[0])}</h3><span class="sub">Live from the server</span></div>${uploadsTable(rows, { by: 1 })}</div>`;
}
function recBody(s, tab) {
  if (tab === 'production') {
    if (!s.prod.length) return `<div class="card"><div class="empty">No production lines are mapped to this site in the Control Tower file.</div></div>`;
    return `<div class="grid g3">${s.prod.map(lineCard).join('')}</div><div class="card" style="margin-top:16px"><div class="card-h"><h3>Daily output — ${esc(s.prod[0].name)}</h3></div>${dailyChart(s.prod[0])}</div>`;
  }
  if (tab === 'attendance') {
    return `<div class="grid g4">${stat('team', '', 'Headcount', s.head, '')}${stat('attendance', pctCls(s.att, .9, .85) === 'good' ? 'g' : 'w', 'Present today', s.present, fmtP(s.att))}${stat('umbrella', '', 'On leave', s.leave, '')}${stat('alert', s.head - s.present - s.leave > 10 ? 'r' : 'g', 'Absent without leave', s.head - s.present - s.leave, '')}</div>
    <div class="card" style="margin-top:16px"><div class="card-h"><h3>Department-wise attendance today (sample)</h3></div><div class="tbl-wrap"><table><thead><tr><th>Department</th><th class="r">Headcount</th><th class="r">Present</th><th class="r">On leave</th><th class="r">Absent</th><th class="r">Attendance</th></tr></thead><tbody>
    ${s.depts.map(x => `<tr><td>${esc(x.d)}</td><td class="r num">${x.head}</td><td class="r num">${x.present}</td><td class="r num">${x.leave}</td><td class="r num">${x.absent}</td><td class="r"><span class="pill ${pctCls(x.present / x.head, .9, .85)}">${fmtP(x.present / x.head)}</span></td></tr>`).join('')}
    </tbody></table></div></div>
    <div class="card" style="margin-top:16px"><div class="card-h"><h3>Last 14 days attendance</h3></div>${trendBars(s.trend)}</div>`;
  }
  if (tab === 'equipment') {
    if (!s.equip.length) return `<div class="card"><div class="empty">No machines listed yet.</div></div>`;
    const bd = s.equip.reduce((a, e) => a + e.bd, 0), ua = s.equip.reduce((a, e) => a + e.work, 0) / s.equip.reduce((a, e) => a + e.avail, 0);
    return `<div class="grid g4">${stat('gear', s.fleetPA < .85 ? 'r' : 'g', 'Fleet availability', fmtP(s.fleetPA, 1), '')}${stat('chart', '', 'Fleet utilisation', fmtP(ua, 1), '')}${stat('overtime', 'w', 'Breakdown hours (MTD)', fmtN(bd, 0), 'hrs')}${stat('alert', s.equip.some(e => e.down) ? 'r' : 'g', 'Machines down now', s.equip.filter(e => e.down).length, `of ${s.equip.length}`)}</div>
    <div class="card" style="margin-top:16px">${equipTable(s)}</div>`;
  }
  if (tab === 'diesel') {
    const rows = s.equip.filter(e => e.norm); if (!rows.length) return `<div class="card"><div class="empty">No diesel machines listed.</div></div>`;
    const tot = rows.reduce((a, e) => a + e.issued, 0), hrs = rows.reduce((a, e) => a + e.work, 0);
    return `<div class="grid g4">${stat('fuel', '', 'HSD issued (MTD)', fmtN(tot, 0), 'L')}${stat('chart', '', 'Average consumption', fmtN(tot / hrs, 1), 'L/hr')}${stat('pick', '', s.tonnesMTD ? 'Diesel per tonne' : 'Machines on diesel', s.tonnesMTD ? fmtN(tot / s.tonnesMTD, 2) : rows.length, s.tonnesMTD ? 'L/T' : '')}${stat('alert', rows.some(e => e.lph > e.norm * 1.1) ? 'r' : 'g', 'Above norm by 10%+', rows.filter(e => e.lph > e.norm * 1.1).length, 'machines')}</div>
    <div class="card" style="margin-top:16px"><div class="tbl-wrap"><table><thead><tr><th>Machine</th><th class="r">Working hrs</th><th class="r">HSD issued (L)</th><th class="r">Actual L/hr</th><th class="r">Norm L/hr</th><th class="r">Variance</th></tr></thead><tbody>
    ${rows.map(e => { const v = e.lph / e.norm - 1; return `<tr><td><b>${esc(e.m)}</b></td><td class="r num">${fmtN(e.work, 0)}</td><td class="r num">${fmtN(e.issued, 0)}</td><td class="r num">${fmtN(e.lph, 1)}</td><td class="r num">${e.norm}</td><td class="r"><span class="pill ${v > 0.1 ? 'bad' : v > 0.03 ? 'warn' : 'good'}">${v > 0 ? '+' : ''}${fmtP(v, 1)}</span></td></tr>`; }).join('')}
    </tbody></table></div></div>`;
  }
  if (tab === 'blasting') {
    if (!s.blasts.length) return `<div class="card"><div class="empty">No blasting at this site (crushing plant).</div></div>`;
    const kg = s.blasts.reduce((a, b) => a + b.kg, 0), t = s.blasts.reduce((a, b) => a + b.tonnes, 0), mf = s.blasts.reduce((a, b) => a + b.misfire, 0);
    return `<div class="grid g4">${stat('blast', '', 'Blasts this month', s.blasts.length, '')}${stat('fuel', '', 'Explosives used', fmtN(kg, 0), 'kg')}${stat('chart', '', 'Average powder factor', fmtN(kg / t, 2), 'kg/T')}${stat('alert', mf ? 'r' : 'g', 'Misfires', mf, '')}</div>
    <div class="card" style="margin-top:16px"><div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Location</th><th class="r">Holes</th><th class="r">Explosive (kg)</th><th class="r">Detonators</th><th class="r">Tonnes blasted</th><th class="r">Powder factor</th><th>Misfire</th><th>Shotfirer</th></tr></thead><tbody>
    ${s.blasts.map(b => `<tr><td>${fmtDate(b.date)}</td><td>${esc(b.loc)}</td><td class="r num">${b.holes}</td><td class="r num">${fmtN(b.kg, 0)}</td><td class="r num">${b.det}</td><td class="r num">${fmtN(b.tonnes, 0)}</td><td class="r num">${fmtN(b.pf, 2)}</td><td>${b.misfire ? '<span class="pill bad">Yes</span>' : '<span class="pill good">No</span>'}</td><td>${esc(b.firer)}</td></tr>`).join('')}
    </tbody></table></div></div>`;
  }
  const sf = s.safety;
  return `<div class="grid g4">${stat('shield', 'g', 'Days since last lost-time injury', sf.lti, 'days')}${stat('alert', 'w', 'Near-misses reported (MTD)', sf.near, '')}${stat('team', '', 'Toolbox talks held (MTD)', sf.tbt, '')}${stat('shield', sf.fa ? 'w' : 'g', 'First-aid cases (MTD)', sf.fa, '')}</div>
  <div class="card" style="margin-top:16px"><div class="card-h"><h3>Recent safety entries</h3></div><div class="tbl-wrap"><table><thead><tr><th>Date</th><th>Type</th><th>What happened</th><th>Action taken</th><th>Status</th></tr></thead><tbody>
  ${sf.incidents.map(x => `<tr><td>${fmtDate(x.date)}</td><td><span class="pill ${x.type === 'Near-miss' ? 'warn' : x.type === 'First aid' ? 'blue' : 'grey'}">${x.type}</span></td><td class="wrap">${esc(x.desc)}</td><td class="wrap">${esc(x.action)}</td><td><span class="pill ${x.status === 'Open' ? 'bad' : 'good'}">${x.status}</span></td></tr>`).join('')}
  </tbody></table></div></div>`;
}
function trendBars(tr) {
  const W = 560, H = 170, pl = 34, pb = 24, pt = 10, sy = v => pt + (H - pt - pb) * (1 - (Math.max(v, .6) - 0.6) / 0.4), gw = (W - pl - 6) / tr.length;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Attendance trend">`;
  [0.6, 0.7, 0.8, 0.9, 1].forEach(v => { s += `<line x1="${pl}" x2="${W - 6}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--line)"/><text class="ax" x="${pl - 6}" y="${sy(v) + 4}" text-anchor="end">${Math.round(v * 100)}</text>`; });
  const start = new Date(TODAY + 'T00:00'); start.setDate(start.getDate() - 13);
  tr.forEach((v, i) => { const x = pl + gw * i + gw * .2, w = gw * .6, dd = new Date(start); dd.setDate(start.getDate() + i);
    s += `<rect x="${x}" y="${sy(v)}" width="${w}" height="${sy(0.6) - sy(v)}" rx="2" fill="${v < .85 ? 'var(--bad)' : v < .9 ? 'var(--warn)' : 'var(--good)'}"/>${i % 2 ? '' : `<text class="ax" x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${dd.getDate()}</text>`}`; });
  s += `<line x1="${pl}" x2="${W - 6}" y1="${sy(0.9)}" y2="${sy(0.9)}" stroke="var(--fg)" stroke-dasharray="4 4" opacity=".4"/>`;
  return `<div class="chart">${s}</svg><div class="legend"><span>Attendance % by day (sample). Dashed line = 90% target.</span></div></div>`;
}
function vRecords() {
  const u = me(); if (!u.sites.includes(S.recSite)) S.recSite = u.sites[0] || 0;
  const s = SD[S.recSite], tab = REC_TABS.find(t => t[0] === S.recTab) || REC_TABS[0];
  const last = load().uploads.find(x => x.site === s.name && x.type === tab[3]);
  return `<div class="card"><div class="card-h"><h3>${ic('records')}Site records</h3>
    ${u.sites.length > 1 ? `<select class="input" id="recSite" style="width:auto;min-width:240px;max-width:100%">${u.sites.map(i => `<option value="${i}" ${i === S.recSite ? 'selected' : ''}>${esc(SITES[i])}</option>`).join('')}</select>` : `<span class="sub">${esc(s.name)} · ${TYPE_LABEL[s.t]}</span>`}</div>
    <div class="tabs">${REC_TABS.map(t => `<button data-rectab="${t[0]}" class="${t[0] === tab[0] ? 'on' : ''}">${ic(t[2])}<span>${t[1]}</span></button>`).join('')}</div>
    <div class="rec-bar"><span>Last upload: ${last ? `<b>${esc(last.by)}</b> · ${fmtDT(last.at)} · ${esc(last.file)}` : 'none yet in the portal'}</span>${u.role === 'ceo' ? '' : `<button class="btn sm primary" data-upl-type="${esc(tab[3])}">${ic('upload')}Upload ${esc(tab[1])} Excel</button>`}</div>
  </div>
  ${recBody(s, tab[0])}
  ${recUploads(s, tab[3])}`;
}

/* ---------- HR ---------- */
function vHRDash() {
  const list = mySD(), ho = isHO(me());
  const head = list.reduce((a, s) => a + s.head, 0), pres = list.reduce((a, s) => a + s.present, 0), q = queues(), d = load();
  return `${welcome(ho ? 'Head Office HR: manpower and attendance at all mining sites, overtime acceptance and employee logins.' : `Site HR for ${esc(me().site)}: manpower, attendance, overtime acceptance and employee logins for your site.`)}
  ${dataNote()}
  ${respBlock()}
  <div class="grid g4">
    ${stat('team', '', 'Total manpower (sample)', fmtN(head, 0), ho ? `${list.length} sites` : '')}
    ${stat('attendance', pres / head < .9 ? 'w' : 'g', 'Present today (sample)', fmtN(pres, 0), fmtP(pres / head, 1))}
    ${stat('employees', '', 'Portal logins', Object.keys(USERS).length, 'active')}
    ${stat('overtime', q.ot.length ? 'w' : 'g', 'Overtime to accept', q.ot.length + q.up.length, q.ot.length ? fmtN(q.ot.reduce((a, x) => a + x.hours, 0)) + ' hrs' : '')}
  </div>
  <div class="grid g-main">
    <div class="card"><div class="card-h"><h3>${ic('attendance')}${ho ? 'Attendance today by site' : 'Attendance today by department'}</h3><button class="btn sm" data-nav="attendance">Details</button></div>
      ${!ho ? list[0].depts.map(x => `<div class="bar-row"><span class="nm">${esc(x.d)}</span><div class="track"><i style="width:${x.present / x.head * 100}%;background:${x.present / x.head < .85 ? 'var(--bad)' : x.present / x.head < .9 ? 'var(--warn)' : 'var(--good)'}"></i></div><span class="pct num">${fmtP(x.present / x.head)}</span></div>`).join('') : [...list].sort((a, b) => a.att - b.att).map(s => `<div class="bar-row"><span class="nm">${esc(s.name)}</span><div class="track"><i style="width:${s.att * 100}%;background:${s.att < .85 ? 'var(--bad)' : s.att < .9 ? 'var(--warn)' : 'var(--good)'}"></i></div><span class="pct num">${fmtP(s.att)}</span></div>`).join('')}
      <div style="font-size:.78rem;color:var(--faint);margin-top:6px">Green ≥ 90% · amber 85–90% · red below 85% · sample until attendance sheets are connected</div></div>
    <div class="card"><div class="card-h"><h3>${ic('overtime')}Overtime by department</h3></div>${otByDept(d.ot)}</div>
  </div>
  <div class="card"><div class="card-h"><h3>${ic('approvals')}Overtime waiting for HR acceptance</h3><button class="btn sm" data-nav="approvals">Open</button></div>${otTable(q.ot, true)}</div>`;
}
function otByDept(ot) {
  const m = {}; ot.filter(x => x.stage !== 'rejected').forEach(x => { m[x.dept] = m[x.dept] || { h: 0, acc: 0 }; m[x.dept].h += x.hours; if (x.stage === 'done') m[x.dept].acc += x.hours; });
  const rows = Object.entries(m).sort((a, b) => b[1].h - a[1].h); if (!rows.length) return `<div class="empty">No overtime.</div>`;
  return `<div class="tbl-wrap"><table><thead><tr><th>Department</th><th class="r">Entered (hrs)</th><th class="r">Accepted (hrs)</th><th class="r">In verification</th></tr></thead><tbody>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r num">${fmtN(v.h)}</td><td class="r num">${fmtN(v.acc)}</td><td class="r num">${fmtN(v.h - v.acc)}</td></tr>`).join('')}</tbody></table></div>`;
}
function vHRAttendance() {
  const depts = ['Mining Operations', 'Plant Operations', 'Mechanical', 'Electrical', 'Civil', 'Geology', 'Safety', 'HR & Admin'];
  return `<div class="card"><div class="card-h"><h3>${ic('attendance')}Site × department attendance today</h3><span class="sub">Present / headcount · sample until attendance sheets are connected</span></div>
  <div class="tbl-wrap"><table><thead><tr><th>Site</th>${depts.map(d => `<th class="r">${d}</th>`).join('')}<th class="r">Total</th></tr></thead><tbody>
  ${mySD().map(s => `<tr><td><b>${esc(s.name)}</b></td>${depts.map(dn => { const x = s.depts.find(y => y.d === dn); return `<td class="r num">${x ? `<span style="color:${x.present / x.head < .85 ? 'var(--bad)' : 'inherit'}">${x.present}/${x.head}</span>` : '<span style="color:var(--faint)">—</span>'}</td>`; }).join('')}<td class="r"><span class="pill ${pctCls(s.att, .9, .85)}">${s.present}/${s.head} · ${fmtP(s.att)}</span></td></tr>`).join('')}
  </tbody></table></div></div>
  <div class="card"><div class="card-h"><h3>Open site records</h3></div><div class="chips">${mySD().map(s => `<button class="chip" data-hrsite="${s.i}">${esc(s.name)}</button>`).join('')}</div></div>`;
}

/* ---------- EMPLOYEES & LOGINS (HR, CEO) ---------- */
let EMP = null, EMP_EDIT = null;
function vEmployees() {
  if (!EMP) { setTimeout(loadEmployees, 0); return `<div class="loading">Loading employees…</div>`; }
  const e = EMP_EDIT, canAll = me().role === 'ceo' || isHO(me());
  const level = x => x.role === 'hr' ? (x.sites.length >= SITES.length ? 'hohr' : 'sitehr') : x.role;
  const roleOpts = [['supervisor', 'Supervisor'], ['depthead', 'Department Head (HOD)'], ['pm', 'Project Manager'], ['sitehr', 'HR (one site)'], ...(canAll ? [['hohr', 'HR (all sites)']] : []), ...(me().role === 'ceo' ? [['ceo', 'CEO']] : [])];
  const allowed = me().role === 'ceo' || isHO(me()) ? SITES.map((_, i) => i) : me().sites;
  const siteChecks = sel => `<div class="site-checks">${allowed.map(i => `<label><input type="checkbox" name="empSite" value="${i}" ${sel.includes(i) || (!e && allowed.length === 1) ? 'checked' : ''}>${esc(SITES[i])}</label>`).join('')}</div>`;
  return `<div class="card"><div class="card-h"><h3>${ic('employees')}${e ? 'Edit ' + esc(e.id) : 'Add an employee login'}</h3>${e ? '<button class="btn sm ghost" id="empCancel">Cancel edit</button>' : `<span class="sub">${me().role === 'ceo' || isHO(me()) ? 'The employee must set their own password at first sign-in' : 'You can create logins for ' + esc(me().site) + ' only'}</span>`}</div>
    <form id="empForm" class="form-grid">
      <div class="field"><label for="empId">Employee ID</label><input class="input num" id="empId" required maxlength="20" placeholder="e.g. SUP-10720" value="${e ? esc(e.id) : ''}" ${e ? 'disabled' : ''}></div>
      <div class="field"><label for="empName">Full name</label><input class="input" id="empName" required maxlength="80" value="${e ? esc(e.name) : ''}"></div>
      <div class="field"><label for="empRole">Login level</label><select class="input" id="empRole">${roleOpts.map(([k, l]) => `<option value="${k}" ${e && level(e) === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="empDept">Department</label><select class="input" id="empDept">${DEPTS.concat(['Human Resources', 'HZL Projects', 'Corporate Office, Udaipur']).map(d => `<option ${e && e.dept === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></div>
      <div class="field"><label for="empTitle">Designation</label><input class="input" id="empTitle" maxlength="80" placeholder="e.g. Site Supervisor — Development" value="${e ? esc(e.title) : ''}"></div>
      <div class="field"><label for="empReports">Reports to</label><input class="input" id="empReports" maxlength="120" placeholder="e.g. Anil Joshi, Head — Mining Operations" value="${e ? esc(e.reportsTo || '') : ''}"></div>
      <div class="field"><label for="empJoined">Joining date</label><input class="input" id="empJoined" type="date" value="${e ? esc(e.joined || '') : ''}"></div>
      ${e ? '<div></div>' : `<div class="field"><label for="empPw">Temporary password</label><input class="input" id="empPw" required minlength="8" maxlength="60" placeholder="At least 8 characters"></div>`}
      <div class="field full"><label>Assigned site(s)</label>${siteChecks(e ? e.sites : [])}<small class="sub">Supervisor and Project Manager: exactly one site. Department Head: one or more sites in the selected department. HR: one site or all sites.</small></div>
      <p class="err full" id="empErr"></p>
      <div class="actions full"><button class="btn primary" type="submit">${e ? 'Save changes' : 'Create login'}</button></div>
    </form></div>
  <div class="card"><div class="card-h"><h3>All employee logins</h3><span class="sub">${EMP.filter(x => x.active).length} active · ${EMP.filter(x => !x.active).length} switched off</span></div>
  <div class="tbl-wrap"><table><thead><tr><th>Employee ID</th><th>Name</th><th>Login level</th><th>Department</th><th>Sites</th><th>Status</th><th></th></tr></thead><tbody>
  ${EMP.map(x => `<tr><td class="num">${esc(x.id)}</td><td><b>${esc(x.name)}</b><br><span style="font-size:.8rem;color:var(--muted)">${esc(x.title || '')}</span></td><td>${x.role === 'hr' ? (x.sites.length >= SITES.length ? 'Head Office HR' : 'Site HR') : ROLE_LABEL[x.role]}</td><td>${esc(x.dept || '')}</td><td class="wrap" style="font-size:.84rem">${x.sites.length >= SITES.length ? 'All sites' : x.sites.map(i => esc(SITES[i] || '')).join(', ')}</td>
    <td>${x.active ? (x.mustChange ? '<span class="pill warn">Must set password</span>' : '<span class="pill good">Active</span>') : '<span class="pill off">Switched off</span>'}</td>
    <td>${x.id === S.uid ? '' : `<button class="btn sm" data-emp-edit="${esc(x.id)}">Edit</button> <button class="btn sm" data-emp-reset="${esc(x.id)}">Reset password</button>${x.id !== S.uid ? ` <button class="btn sm" data-emp-active="${esc(x.id)}" data-v="${x.active ? 0 : 1}">${x.active ? 'Switch off' : 'Switch on'}</button>` : ''}`}</td></tr>`).join('')}
  </tbody></table></div></div>`;
}
async function loadEmployees() { try { EMP = await api('GET', '/api/users'); if (S.view === 'employees') render(); } catch (e) { toast(e.message); } }
function resetDialog(id) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<form class="modal" style="max-width:420px" id="rsForm"><h3 style="font-size:1.3rem">Reset password for ${esc(id)}</h3>
    <p style="margin:0;color:var(--muted)">Give this temporary password to the employee. They must choose their own at next sign-in.</p>
    <div class="field"><label for="rsPw">Temporary password</label><input class="input" id="rsPw" required minlength="8" maxlength="60" value="Skk@${Math.floor(1000 + Math.random() * 9000)}x"></div>
    <p class="err" id="rsErr"></p><div class="actions"><button class="btn primary" type="submit">Reset password</button><button class="btn" type="button" data-close>Cancel</button></div></form>`;
  document.body.appendChild(bg);
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) bg.remove(); });
  bg.querySelector('#rsForm').onsubmit = async e => { e.preventDefault();
    try { await api('POST', `/api/users/${encodeURIComponent(id)}`, { password: bg.querySelector('#rsPw').value }); bg.remove(); EMP = null; toast(`Password reset for ${id}. Tell them the temporary password.`); render(); } catch (err) { bg.querySelector('#rsErr').textContent = err.message; } };
}

/* ---------- CEO ---------- */
function ceoKPIs() {
  const n = LINES.length, c = { Behind: 0, 'At Risk': 0, 'On Track': 0, Exceeding: 0 }; LINES.forEach(l => c[l.status]++);
  const eq = LINES.reduce((a, l) => a + l.pct, 0) / n;
  const risk = LINES.filter(l => l.fin && (l.status === 'Behind' || l.status === 'At Risk')).reduce((a, l) => a + l.balance, 0);
  return { n, c, eq, risk };
}
function scoreTable(list) {
  const d = load();
  return `<div class="tbl-wrap"><table><thead><tr><th>Site</th><th class="r">Production vs plan</th><th class="r">Attendance*</th><th class="r">Fleet availability*</th><th class="r">HSD (MTD)*</th><th class="r">Blasts*</th><th class="r">Near-misses*</th><th class="r">LTI-free days*</th><th>Last upload</th><th></th></tr></thead><tbody>
  ${list.map(s => { const last = d.uploads.find(x => x.site === s.name);
    return `<tr><td><b>${esc(s.name)}</b><br><span style="font-size:.78rem;color:var(--faint)">${TYPE_LABEL[s.t]}</span></td>
    <td class="r">${s.prodPct == null ? '—' : `<span class="pill ${pctCls(s.prodPct, 1, .9)}">${fmtP(s.prodPct)}</span>`}</td>
    <td class="r"><span class="pill ${pctCls(s.att, .9, .85)}">${fmtP(s.att)}</span></td>
    <td class="r"><span class="pill ${pctCls(s.fleetPA, .9, .8)}">${fmtP(s.fleetPA)}</span></td>
    <td class="r num">${fmtN(s.diesel / 1000, 1)} kL</td><td class="r num">${s.blasts.length || '—'}</td><td class="r num">${s.safety.near}</td><td class="r num">${s.safety.lti}</td>
    <td>${last ? `${fmtDT(last.at)}<br><span style="font-size:.78rem;color:var(--faint)">${esc(last.type.split(':')[0])}</span>` : '<span class="pill bad">None</span>'}</td>
    <td><button class="btn sm" data-hrsite="${s.i}">Records</button></td></tr>`; }).join('')}
  </tbody></table></div><div style="font-size:.78rem;color:var(--faint);margin-top:6px">* Sample figures until the matching Excel templates are connected. Production and last upload are live.</div>`;
}
function vScorecard() { return `<div class="card"><div class="card-h"><h3>${ic('scorecard')}Site scorecard — all mining sites</h3><span class="sub">Production as of ${esc(AS_OF.label)}</span></div>${scoreTable(SD)}</div>`; }
function approvedExcelInsights() {
  const reports = load().uploads.filter(x => x.stage === 'approved' && x.type === 'Daily Production Report' && Array.isArray(x.preview) && x.preview.length > 1);
  if (!reports.length) return `<div class="card"><div class="card-h"><h3>${ic('chart')}Approved Excel production — CEO view</h3></div><div class="empty">No fully approved Daily Production Reports yet. Graphs will appear here after both approval levels are complete.</div></div>`;
  const latest = reports.slice(0, 12), sums = new Map();
  latest.forEach(report => {
    const headers = report.preview[0] || [];
    headers.forEach((h, i) => {
      const label = String(h || '').trim();
      if (!label || /date|shift|remarks|comment|name|location|face/i.test(label)) return;
      let total = 0, count = 0;
      report.preview.slice(1).forEach(row => {
        const raw = row[i], value = typeof raw === 'number' ? raw : Number(String(raw ?? '').replace(/,/g, '').trim());
        if (raw !== '' && raw != null && Number.isFinite(value)) { total += value; count++; }
      });
      if (count) sums.set(label, (sums.get(label) || 0) + total);
    });
  });
  const values = [...sums.entries()].sort((x,y) => y[1]-x[1]).slice(0,6), max = Math.max(1,...values.map(x=>x[1]));
  const bars = values.map(([label,value]) => `<div class="bar-row"><span class="nm">${esc(label)}</span><div class="track"><i style="width:${Math.max(2,value/max*100)}%;background:var(--blue)"></i></div><span class="pct">${fmtN(value,1)}</span></div>`).join('');
  return `<div class="card"><div class="card-h"><h3>${ic('chart')}Approved Excel production — CEO view</h3><span class="sub">${reports.length} fully approved report(s)</span></div><div class="route-note">Aggregated numeric columns from the latest approved Daily Production Reports only. Pending and returned files are excluded.</div>${values.length ? bars : '<div class="empty">The approved reports do not contain numeric columns to graph.</div>'}<div class="sub" style="margin-top:10px">Reports included: ${latest.map(x=>esc(x.site+' · '+x.date)).join(' | ')}</div></div>`;
}
function vCEODash() {
  const k = ceoKPIs(), cats = ['All', ...CAT_ORDER.filter(c => LINES.some(l => l.cat === c))], d = load();
  const shown = S.ceoCat === 'All' ? LINES : LINES.filter(l => l.cat === S.ceoCat);
  const news = d.ch.filter(c => c.status === 'new'), open = d.ch.filter(c => c.status === 'assigned' || c.status === 'progress');
  const overdue = open.filter(c => c.due && daysBetween(TODAY, c.due) < 0);
  return `<section class="welcome">${RIDGE}<div style="position:relative;z-index:1"><h1>Mining Control Tower</h1><p>${SITES.length} mining sites · ${k.n} production lines · as of ${esc(AS_OF.label)} (day ${AS_OF.day} of ${AS_OF.days})</p></div>
    <button class="btn red" id="tvBtn" style="position:relative;z-index:1">${ic('tv')}Start TV mode</button></section>
  ${dataNote()}
  ${approvedExcelInsights()}
  <div class="grid g4">
    ${stat('chart', k.eq < .9 ? 'r' : 'g', 'Achievement (MTD)', fmtP(k.eq, 1), 'equal-weighted')}
    <div class="card stat"><div class="ic g">${ic('approvals')}</div><div><div class="lbl">Lines on track</div><div class="val">${k.c['On Track'] + k.c.Exceeding}<small>of ${k.n}</small></div>
      <div class="chips" style="gap:5px;margin-top:4px"><span class="pill bad">${k.c.Behind} behind</span><span class="pill warn">${k.c['At Risk']} at risk</span></div></div></div>
    ${stat('alert', 'r', '₹ value at risk', fmtINR(k.risk), '')}
    ${stat('challenges', news.length ? 'w' : 'g', 'Challenges waiting for you', news.length, `${open.length} open · ${overdue.length} overdue`)}
  </div>
  <div class="card"><div class="card-h"><h3>${ic('challenges')}Challenges & responsibilities</h3><button class="btn sm primary" data-nav="challenges">${news.length ? `Assign ${news.length} new` : 'Open tracker'}</button></div>${chTable([...news, ...open].slice(0, 5))}</div>
  <div class="grid g-main">
    <div class="card"><div class="card-h"><h3>${ic('chart')}Every line, worst to best</h3></div>${barsList(LINES)}</div>
    <div class="card"><div class="card-h"><h3>${ic('alert')}What needs a look today</h3></div>${alertsHTML(computeAlerts(LINES), 7)}</div>
  </div>
  <div class="card"><div class="card-h"><h3>${ic('scorecard')}Site scorecard</h3><button class="btn sm" data-nav="scorecard">Full view</button></div>${scoreTable(SD)}</div>
  <div class="card"><div class="card-h"><h3>${ic('sites')}Business units</h3><div class="chips">${cats.map(c => `<button class="chip ${c === S.ceoCat ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
    <div class="grid g3">${shown.map(lineCard).join('')}</div></div>`;
}
function vSites() {
  const cat = S.ceoCat, rows = (cat === 'All' ? LINES : LINES.filter(l => l.cat === cat));
  return `<div class="card"><div class="card-h"><h3>${ic('sites')}All production lines</h3><div class="chips">${['All', ...CAT_ORDER.filter(c => LINES.some(l => l.cat === c))].map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
  <div class="tbl-wrap"><table><thead><tr><th>Business unit</th><th>Line</th><th>UOM</th><th class="r">Monthly target</th><th class="r">Achieved</th><th class="r">% of pace</th><th class="r">Avg / day</th><th class="r">Needed / day</th><th class="r">Projected month-end</th><th>Status</th></tr></thead><tbody>
  ${rows.map(l => { const f = v => l.uom === 'Amount' ? fmtINR(v) : fmtN(v); return `<tr><td>${esc(l.cat)}</td><td><b>${esc(l.name)}</b></td><td>${l.uom}</td><td class="r num">${l.uom === 'Amount' ? fmtINR(l.target) : fmtN(l.target, 0)}</td><td class="r num">${f(l.achieved)}</td><td class="r num" style="color:${stColor(l.status)};font-weight:600">${fmtP(l.pct, 1)}</td><td class="r num">${f(l.avg)}</td><td class="r num">${f(l.asking)}</td><td class="r num">${l.uom === 'Amount' ? fmtINR(l.projected) : fmtN(l.projected, 0)} <span style="color:var(--faint)">(${fmtP(l.projected / l.target)})</span></td><td>${stPill(l.status)}</td></tr>`; }).join('')}
  </tbody></table></div></div>`;
}
function vFeed() { const d = load(); return `<div class="card"><div class="card-h"><h3>${ic('feed')}All Excel uploads</h3><span class="sub">Every file uploaded by site staff</span></div>${uploadsTable(d.uploads, { by: 1 })}</div>`; }

/* ---------- PROFILE ---------- */
function vProfile() {
  const u = me();
  return `<div class="grid g-main"><div class="card"><div class="card-h"><h3>${ic('profile')}My profile</h3></div>
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:14px"><span class="avatar" style="width:64px;height:64px;font-size:1.1rem">${esc(u.initials)}</span><div><h2 style="font-size:1.5rem">${esc(u.name)}</h2><div style="color:var(--muted)">${esc(u.title)}</div></div></div>
    <div class="kv"><div>Employee ID</div><div class="num">${S.uid}</div><div>Login level</div><div>${ROLE_LABEL[u.role]}</div><div>Department</div><div>${esc(u.dept)}</div><div>Site</div><div>${esc(u.site)}</div><div>Reports to</div><div>${esc(u.reportsTo)}</div><div>Joining date</div><div>${fmtDate(u.joined)}</div></div></div>
    <div class="card"><div class="card-h"><h3>Change password</h3></div>
      <form id="pwForm" style="display:flex;flex-direction:column;gap:10px">
        <div class="field"><label for="cp">Current password</label><input class="input" id="cp" type="password" autocomplete="current-password" required></div>
        <div class="field"><label for="np">New password</label><input class="input" id="np" type="password" autocomplete="new-password" placeholder="At least 8 characters, letters and numbers" minlength="8" required></div>
        <p class="err" id="pwErr"></p><button class="btn" type="submit">Update password</button></form>
    </div></div>`;
}

/* ---------- modal / toast ---------- */
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status'); document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }
async function openUpload(id) {
  let u; try { u = await api('GET', `/api/uploads/${encodeURIComponent(id)}`); } catch (e) { toast(e.message); return; }
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(u.file)}">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h3 style="font-size:1.3rem">${esc(u.type)} · ${u.id}</h3><span style="margin-left:auto;display:flex;gap:8px">${u.hasFile ? `<a class="btn sm primary" href="/api/uploads/${encodeURIComponent(u.id)}/file">Download Excel</a>` : ''}<button class="btn sm" data-close>Close</button></span></div>
    <div class="file-info"><span>File <b>${esc(u.file)}</b></span><span>Site <b style="font-family:var(--f-body)">${esc(u.site)}</b></span><span>By <b style="font-family:var(--f-body)">${esc(u.by)}</b></span><span>Report date <b>${esc(u.date || '')}</b></span><span>Rows <b>${u.rows}</b></span><span>${stagePill(u)}</span></div>
    ${u.note ? `<div><b>Remarks:</b> ${esc(u.note)}</div>` : ''}
    ${u.log && u.log.length ? `<div style="font-size:.85rem;color:var(--muted)">${u.log.map(l => `${esc(l[1])} ${l[3] ? 'returned' : 'verified'}: ${esc(l[0])} (${fmtDT(l[2])})`).join(' · ')}</div>` : ''}
    ${u.preview ? `<div class="sheet-prev">${sheetTable(u.preview)}</div>` : `<div class="empty">This is a sample record created at setup, so there is no file to show.</div>`}
  </div>`;
  document.body.appendChild(bg);
  const close = () => { bg.remove(); document.removeEventListener('keydown', k); };
  const k = e => { if (e.key === 'Escape') close(); };
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', k);
}

/* ---------- TV mode ---------- */
function startTV() {
  const k = ceoKPIs(); const byCat = {}; LINES.forEach(l => (byCat[l.cat] ||= []).push(l));
  const slides = [{ t: 'overview' }, { t: 'alerts' }, { t: 'resp' }, ...CAT_ORDER.filter(c => byCat[c]).map(c => ({ t: 'cat', c }))];
  let i = 0;
  const tv = document.createElement('div'); tv.className = 'tv'; document.body.appendChild(tv);
  const draw = () => {
    const s = slides[i]; let body = '';
    if (s.t === 'overview') body = `<div class="kick">Company-wide · ${k.n} production lines</div><h2>Where we stand today</h2>
      <div class="tv-cards">${[['Achievement (MTD)', fmtP(k.eq, 1)], ['Lines on track', `${k.c['On Track'] + k.c.Exceeding} / ${k.n}`], ['₹ value at risk', fmtINR(k.risk)], ['Days remaining', AS_OF.days - AS_OF.day]].map(x => `<div class="tv-card"><div style="color:var(--tv-soft);letter-spacing:.1em;text-transform:uppercase;font-size:.8rem">${x[0]}</div><div class="big">${x[1]}</div></div>`).join('')}</div>
      <div class="tv-card">${[...LINES].sort((a, b) => a.pct - b.pct).map(l => `<div class="bar-row" style="padding:3px 0"><span class="nm">${esc(l.name)}</span><div class="track"><i style="width:${Math.min(100, l.pct * 100 / 1.335)}%;background:${stColor(l.status)}"></i></div><span class="pct" style="color:${stColor(l.status)}">${fmtP(l.pct)}</span></div>`).join('')}</div>`;
    else if (s.t === 'alerts') body = `<div class="kick">Attention required</div><h2>What needs a look today</h2><div class="tv-cards" style="grid-template-columns:1fr">${computeAlerts(LINES).slice(0, 6).map(a => `<div class="tv-card" style="border-left:5px solid ${a.lv === 'crit' ? '#FF6B5E' : a.lv === 'warn' ? '#F0B429' : '#8FA6FF'}"><b style="font-size:1.15rem">${esc(a.t)}</b><span style="color:var(--tv-soft)">${esc(a.d)}</span></div>`).join('')}</div>`;
    else if (s.t === 'resp') { const open = load().ch.filter(c => c.status === 'assigned' || c.status === 'progress').sort((a, b) => (a.due || '').localeCompare(b.due || ''));
      body = `<div class="kick">Set by ${esc(ceoLabel())}</div><h2>Responsibilities and deadlines</h2><div class="tv-cards" style="grid-template-columns:1fr">${open.map(c => { const di = dueInfo(c); return `<div class="tv-card" style="border-left:5px solid ${di.cls === 'bad' ? '#FF6B5E' : di.cls === 'warn' ? '#F0B429' : '#5FC2CC'}"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b style="font-size:1.15rem">${esc(c.title)}</b><span class="pill ${di.cls}">${di.txt}</span></div><span style="color:var(--tv-soft)">${esc(uName(c.owner))} · ${esc(USERS[c.owner] ? USERS[c.owner].title : '')} · complete by ${fmtDate(c.due)}</span></div>`; }).join('') || '<div class="tv-card">No open responsibilities.</div>'}</div>`; }
    else body = `<div class="kick">Business unit</div><h2>${esc(s.c)}</h2><div class="tv-cards">${byCat[s.c].map(l => `<div class="tv-card"><div style="display:flex;justify-content:space-between;gap:8px"><span class="nm">${esc(l.name)}</span>${stPill(l.status)}</div><div class="big" style="color:${stColor(l.status)}">${fmtP(l.pct, 1)}</div><div class="track"><i style="width:${Math.min(100, l.pct * 100 / 1.335)}%;background:${stColor(l.status)}"></i></div><div class="m"><span>Achieved <b>${fmtV(l.achieved, l.uom)}</b></span><span>Target <b>${fmtV(l.target, l.uom, 0)}</b></span></div>${spark(l.daily, stColor(l.status))}<div class="m"><span>Avg/day <b>${fmtV(l.avg, l.uom)}</b></span><span>Needs/day <b>${fmtV(l.asking, l.uom)}</b></span></div></div>`).join('')}</div>`;
    tv.innerHTML = `<div class="tv-top"><b>SKK · Site Rotation</b><span>Mining Control Tower</span><span style="color:var(--tv-soft);letter-spacing:0;text-transform:none;font-family:var(--f-mono)">As of ${esc(AS_OF.label)} · Day ${AS_OF.day}/${AS_OF.days}</span><span class="clk" id="tvClk"></span><button data-tvprev aria-label="Previous slide">‹</button><button data-tvnext aria-label="Next slide">›</button><button data-tvexit>Exit TV mode</button></div>
      <div class="tv-body">${body}</div><div class="tv-dots">${slides.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>`;
    tick();
  };
  const tick = () => { const c = tv.querySelector('#tvClk'); if (c) c.textContent = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); };
  const go = n => { i = (i + n + slides.length) % slides.length; draw(); };
  const clk = setInterval(tick, 15000);
  // refresh data from server every 5 minutes while the TV is on
  const pull = setInterval(() => api('GET', '/api/state').then(hydrate).catch(() => {}), 5 * 60e3);
  const exit = () => { clearInterval(S.tvTimer); clearInterval(clk); clearInterval(pull); tv.remove(); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} render(); };
  tv.addEventListener('click', e => { if (e.target.closest('[data-tvexit]')) exit(); else if (e.target.closest('[data-tvnext]')) go(1); else if (e.target.closest('[data-tvprev]')) go(-1); });
  draw(); S.tvTimer = setInterval(() => go(1), 20000);
  try { tv.requestFullscreen && tv.requestFullscreen().catch(() => {}); } catch (e) {}
}

/* ---------- bindings ---------- */
function bindView() {
  if (me().role === 'depthead' && S.view === 'approvals') loadMonthlyApprovalQueue();
  if (me().role === 'pm' && S.view === 'dashboard') loadMonthlyPMApprovalQueue();
  const c = $('#content');
  const on = (sel, fn) => c.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
  on('[data-view-upload]', b => openUpload(b.dataset.viewUpload));
  const act = (kind, id, ok, note = '') => doAct(() => api('POST', '/api/act', { kind, id, ok, note }), ok ? (kind === 'L' ? `${id} approved` : kind === 'U' ? `${id} approved` : me().role === 'hr' ? `${id} accepted` : `${id} verified and sent to the next level`) : `${id} returned`);
  on('[data-approve]', b => { const [k, id] = b.dataset.approve.split(':'); b.disabled = true; act(k, id, true); });
  on('[data-reject]', b => { const [k, id] = b.dataset.reject.split(':'); const note = k === 'U' ? prompt('Reason for returning this report to the Supervisor:') : ''; if (k === 'U' && note === null) return; b.disabled = true; act(k, id, false, note || 'Please correct and resubmit.'); });
  on('[data-cat]', b => { S.ceoCat = b.dataset.cat; render(); });
  on('[data-pmline]', b => { S.pmLine = +b.dataset.pmline; render(); });
  on('[data-sheet]', b => { S.uplSheet = +b.dataset.sheet; render(); });
  on('[data-rectab]', b => { S.recTab = b.dataset.rectab; render(); });
  on('[data-rec]', b => { S.recTab = b.dataset.rec; S.view = 'records'; render(); });
  on('[data-hrsite]', b => { S.recSite = +b.dataset.hrsite; S.recTab = me().role === 'hr' ? 'attendance' : 'production'; S.view = 'records'; render(); window.scrollTo(0, 0); });
  on('[data-upl-type]', b => { S.uplType = b.dataset.uplType; S.upl = null; S.view = 'upload'; render(); window.scrollTo(0, 0); });
  const rs = $('#recSite'); if (rs) rs.onchange = () => { S.recSite = +rs.value; render(); };
  const tvb = $('#tvBtn'); if (tvb) tvb.onclick = startTV;

  // challenges
  const chf = $('#chForm'); if (chf) chf.onsubmit = e => { e.preventDefault(); doAct(() => api('POST', '/api/challenges', { title: $('#chTitle').value, site: $('#chSite').value, cat: $('#chCat').value, detail: $('#chDetail').value }), 'Challenge sent to CEO dashboard'); };
  const ctf = $('#ceoTaskForm'); if (ctf) ctf.onsubmit = e => { e.preventDefault(); const o = $('#ctOwner').value; doAct(() => api('POST', '/api/challenges', { title: $('#ctTitle').value, site: $('#ctSite').value, cat: $('#ctCat').value, owner: o, due: $('#ctDue').value, instruction: $('#ctIns').value }), `Assigned to ${uName(o)}`); };
  on('[data-ch-assign]', b => { const id = b.dataset.chAssign, o = $('#ow-' + id).value; doAct(() => api('POST', `/api/challenges/${id}/assign`, { owner: o, due: $('#du-' + id).value, instruction: $('#in-' + id).value }), `${id} assigned to ${uName(o)}`); });
  on('[data-ch-update]', b => { const id = b.dataset.chUpdate; doAct(() => api('POST', `/api/challenges/${id}/update`, { action: 'update', text: $('#upd-' + id).value }), `Update posted for ${ceoName()}`); });
  on('[data-ch-start]', b => { const id = b.dataset.chStart; doAct(() => api('POST', `/api/challenges/${id}/update`, { action: 'start' }), 'Marked as started'); });
  on('[data-ch-done]', b => { const id = b.dataset.chDone; doAct(() => api('POST', `/api/challenges/${id}/update`, { action: 'done', text: ($('#upd-' + id) || {}).value || '' }), `Marked done. ${ceoName()} can see it.`); });


  // Monthly workbook spreadsheet editing
  const workbookLoad = $('#workbookLoad'); if (workbookLoad) workbookLoad.onclick = loadMonthlyWorkbook;
  const workbookBack = $('#workbookBack'); if (workbookBack) workbookBack.onclick = async () => { if (S.workbookLock?.token) await releaseWorkbookEditing(true); S.workbookData = null; S.workbookLock = null; S.workbookFinishedEditing = false; clearInterval(S.workbookLockTimer); render(); };
  on('[data-workbook-tab]', b => { S.workbookTab = +b.dataset.workbookTab; render(); });
  const workbookEdit = $('#workbookEdit'); if (workbookEdit) workbookEdit.onclick = acquireWorkbookEditing;
  const workbookFinish = $('#workbookFinish'); if (workbookFinish) workbookFinish.onclick = () => releaseWorkbookEditing(true);
  const workbookSave = $('#workbookSave');
  if (workbookSave) workbookSave.onclick = async () => {
    const edits = [...document.querySelectorAll('[data-workbook-cell]')].filter(input => input.value !== input.dataset.original).map(input => {
      const raw = input.value.trim();
      return { address: input.dataset.workbookCell, value: raw === '' ? null : (/^-?(?:\d+\\.?\d*|\\.\d+)$/.test(raw) ? Number(raw) : raw) };
    });
    if (!edits.length) { const m=$('#workbookMessage'); if(m)m.textContent='No cell changes to save.'; return; }
    workbookSave.disabled = true; workbookSave.textContent = 'Saving…';
    const message = $('#workbookMessage');
    try {
      const result = await api('POST', `/api/monthly-workbook/${encodeURIComponent(S.workbookMonth)}/cells`, { edits, lockToken: S.workbookLock?.token });
      if (message) message.textContent = result.message;
      S.workbookLock = { locked: false, canEdit: false, owner: null }; S.workbookFinishedEditing = true;
      S.workbookData = await api('GET', `/api/monthly-workbook/${encodeURIComponent(S.workbookMonth)}`);
      render();
      const m=$('#workbookMessage'); if(m)m.textContent=result.message;
    } catch(e) { if(message)message.textContent=e.message; }
    finally { const b=$('#workbookSave'); if(b){b.disabled=false;b.textContent='Save changes';} }
  };

  // Excel-style navigation. Use a single delegated handler so it also works
  // after the workbook is re-rendered, and parse real Excel addresses correctly.
  if (!document.__workbookKeyboardNavigation) {
    document.addEventListener('keydown', e => {
      const input = e.target.closest?.('input[data-workbook-cell]');
      if (!input) return;
      const key = e.key;
      if (!['Enter','PageDown','PageUp','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(key)) return;
      const address = String(input.dataset.workbookCell || '').replace(/\$/g, '').toUpperCase();
      const match = address.match(/^([A-Z]+)(\d+)$/);
      if (!match) return;
      const colNumber = letters => [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
      const current = { row: Number(match[2]), col: colNumber(match[1]) };
      const vertical = ['Enter','PageDown','PageUp','ArrowDown','ArrowUp'].includes(key);
      const direction = ['PageUp','ArrowUp','ArrowLeft'].includes(key) ? -1 : 1;
      const candidates = [...document.querySelectorAll('input[data-workbook-cell]')].map(el => {
        const m = String(el.dataset.workbookCell || '').replace(/\$/g, '').toUpperCase().match(/^([A-Z]+)(\d+)$/);
        return m ? { el, row: Number(m[2]), col: colNumber(m[1]) } : null;
      }).filter(Boolean).filter(item => item.el !== input && (
        vertical
          ? item.col === current.col && (direction > 0 ? item.row > current.row : item.row < current.row)
          : item.row === current.row && (direction > 0 ? item.col > current.col : item.col < current.col)
      ));
      candidates.sort((a, b) => vertical
        ? direction * (a.row - b.row)
        : direction * (a.col - b.col));
      if (!candidates.length) return;
      e.preventDefault();
      candidates[0].el.focus();
      candidates[0].el.select();
    });
    document.__workbookKeyboardNavigation = true;
  }
  if (S.view === 'daily-entry' && me().role === 'supervisor' && !S.workbookData && !S.workbookMonthsLoaded && !S.workbookMonthsLoading) {
    S.workbookMonthsLoading = true;
    api('GET','/api/monthly-templates').then(rows => {
      if (S.view !== 'daily-entry') return;
      S.workbookMonths = Array.isArray(rows) ? rows : [];
      S.workbookMonthsLoaded = true;
      // A workbook is shown only after the server confirms that its month is uploaded.
      if (!S.workbookMonths.some(x => x.report_month === S.workbookMonth)) {
        S.workbookData = null; S.workbookMonth = ''; S.workbookLock = null;
        clearInterval(S.workbookLockTimer);
      }
      render();
    }).catch(e=>toast('Could not load uploaded production months: ' + e.message))
      .finally(() => { S.workbookMonthsLoading = false; });
  }
  // Monthly production workbook upload
  const monthlySubmit = $('#monthlySubmit');
  if (monthlySubmit) {
    const fileInput = $('#monthlyFile'), message = $('#monthlyMessage'), history = $('#monthlyHistory');
    api('GET', '/api/monthly-templates').then(rows => {
      history.textContent = rows.length ? 'Uploaded months: ' + rows.map(x => `${x.month_name} ${x.report_month.slice(0,4)} — ${x.file_name}`).join(' · ') : 'No monthly workbooks uploaded yet.';
    }).catch(e => { history.textContent = e.message; });
    const lockMessage=$('#monthlyLockMessage');
    const checkMonthlyUploadLock=async()=>{
      try{
        const status=await api('GET','/api/monthly-templates/upload-lock');
        if(status.locked){
          monthlySubmit.disabled=true;
          lockMessage.textContent=status.sameUserOtherDevice?'Your account is uploading a workbook from another device. Upload is disabled here until it finishes.':`${status.owner||'Another supervisor'} is uploading a monthly workbook. Please wait.`;
        }else{
          if(!['Reserving upload…','Validating…'].includes(monthlySubmit.textContent))monthlySubmit.disabled=false;
          lockMessage.textContent='Upload is available. Once one supervisor starts, other supervisors are temporarily blocked.';
        }
      }catch(e){lockMessage.textContent='Could not check upload availability: '+e.message;}
    };
    checkMonthlyUploadLock();
    clearInterval(S.monthlyUploadPollTimer);
    S.monthlyUploadPollTimer=setInterval(()=>{if(S.view==='upload')checkMonthlyUploadLock();},5000);
    monthlySubmit.onclick=async()=>{
      const file=fileInput.files[0];message.textContent='';
      if(!file||!/\.xlsx$/i.test(file.name)){message.textContent='Choose an .xlsx workbook.';return;}
      if(file.size>10*1024*1024){message.textContent='File is over 10 MB.';return;}
      monthlySubmit.disabled=true;monthlySubmit.textContent='Reserving upload…';let lockToken=null;
      try{
        const reservation=await api('POST','/api/monthly-templates/upload-lock/acquire',{});
        if(!reservation.acquired)throw new Error(reservation.sameUserOtherDevice?'Your account is already uploading from another device. Please wait.':`${reservation.owner||'Another supervisor'} is uploading. Please wait.`);
        lockToken=reservation.token;
        const fd=new FormData();fd.append('file',file);fd.append('uploadLockToken',lockToken);
        monthlySubmit.textContent='Validating…';
        const result=await api('POST','/api/monthly-templates',fd,true);
        message.textContent=`Validated and saved: ${result.monthName} ${result.month.slice(0,4)}. ${result.dateHeaderRows} date-header rows checked.`;
        fileInput.value='';
        const rows=await api('GET','/api/monthly-templates');S.workbookMonths=Array.isArray(rows)?rows:[];S.workbookMonthsLoaded=true;
        history.textContent=rows.length?'Uploaded months: '+rows.map(x=>`${x.month_name} ${x.report_month.slice(0,4)} — ${x.file_name}`).join(' · '):'No monthly workbooks uploaded yet.';
      }catch(e){message.textContent=e.message;}
      finally{
        if(lockToken)try{await api('POST','/api/monthly-templates/upload-lock/release',{lockToken});}catch(_){}
        monthlySubmit.textContent='Validate and upload monthly workbook';await checkMonthlyUploadLock();
      }
    };
  }

  // upload
  const f = $('#uplFile'), drop = $('#drop');
  if (f) f.onchange = () => readFile(f.files[0]);
  if (drop) { ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => readFile(e.dataTransfer.files[0])); }
  const ut = $('#uplType'); if (ut) ut.onchange = () => { S.uplType = ut.value; if (S.upl) Object.assign(S.upl, keepForm()); render(); };
  ['uplSite', 'uplDate', 'uplShift'].forEach(id => { const el = $('#' + id); if (el && S.upl) el.onchange = () => Object.assign(S.upl, keepForm()); });
  const smp = $('#uplSample'); if (smp) smp.onclick = () => {
    if (typeof XLSX === 'undefined') { toast('Excel tool did not load. Check your internet connection.'); return; }
    const t = $('#uplType').value, rows = sampleSheet(t), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Sheet1');
    const blob = new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const name = `${(SITES[me().sites[0]] || 'Site').split(/[ ,]/)[0]}_${t.split(/[ :(]/)[0]}_${TODAY}_sample.xlsx`;
    handleWorkbook(new File([blob], name, { type: blob.type }), [analyseSheet('Sheet1', rows)]);
  };
  const clr = $('#uplClear'); if (clr) clr.onclick = () => { S.upl = null; S.uplFile = null; render(); };
  const sub = $('#uplSubmit'); if (sub) sub.onclick = submitUpload;

  // overtime
  const otf = $('#otForm'); if (otf) otf.onsubmit = e => { e.preventDefault(); const dept = $('#otDept').value;
    doAct(() => api('POST', '/api/overtime', { emp: $('#otEmp').value, name: $('#otName').value, dept, date: $('#otDate').value, hours: +$('#otHrs').value, reason: $('#otReason').value }),
      me().role === 'depthead' ? 'Sent to Project Manager for verification' : `Sent to ${dept} Head for verification`); };

  // leave
  const lv = $('#lvForm'); if (lv) lv.onsubmit = async e => { e.preventDefault(); $('#lvErr').textContent = '';
    try { await api('POST', '/api/leaves', { type: $('#lvType').value, from: $('#lvFrom').value, to: $('#lvTo').value, reason: $('#lvReason').value, cover: $('#lvCover').value }); await refresh(); toast('Leave request submitted'); }
    catch (err) { $('#lvErr').textContent = err.message; } };

  // password
  const pw = $('#pwForm'); if (pw) pw.onsubmit = async e => { e.preventDefault(); $('#pwErr').textContent = '';
    try { await api('POST', '/api/password', { current: $('#cp').value, password: $('#np').value }); $('#cp').value = ''; $('#np').value = ''; toast('Password updated'); }
    catch (err) { $('#pwErr').textContent = err.message; } };

  // employees
  const er = $('#empRole');
  const syncLevel = () => { // Head Office HR = all sites; Site HR = one site
    const boxes = [...document.querySelectorAll('input[name="empSite"]')], ho = er.value === 'hohr';
    boxes.forEach(x => { if (ho) x.checked = true; x.disabled = ho; });
    if (er.value === 'hohr' || er.value === 'sitehr') { const d = $('#empDept'); if ([...d.options].some(o => o.value === 'Human Resources')) d.value = 'Human Resources'; }
  };
  if (er) { er.onchange = syncLevel; syncLevel(); }
  const ef = $('#empForm'); if (ef) ef.onsubmit = async e => { e.preventDefault(); $('#empErr').textContent = '';
    const lvl = $('#empRole').value;
    let sites = [...document.querySelectorAll('input[name="empSite"]:checked')].map(x => +x.value);
    if (lvl === 'hohr') sites = SITES.map((_, i) => i);
    if (['supervisor','pm','sitehr'].includes(lvl) && sites.length !== 1) { $('#empErr').textContent = `${lvl === 'pm' ? 'Project Manager' : lvl === 'supervisor' ? 'Supervisor' : 'Site HR'} must have exactly one site selected.`; return; }
     if (lvl === 'depthead' && !$('#empDept').value) { $('#empErr').textContent = 'Select the Department Head department.'; return; }
    const body = { name: $('#empName').value, role: lvl === 'hohr' || lvl === 'sitehr' ? 'hr' : lvl, dept: $('#empDept').value, title: $('#empTitle').value, reportsTo: $('#empReports').value, joined: $('#empJoined').value, sites };
    try {
      if (EMP_EDIT) await api('POST', `/api/users/${encodeURIComponent(EMP_EDIT.id)}`, body);
      else await api('POST', '/api/users', { ...body, id: $('#empId').value, password: $('#empPw').value });
      const msg = EMP_EDIT ? `${EMP_EDIT.id} updated` : `Login created for ${$('#empId').value.toUpperCase()}. Give them the temporary password.`;
      EMP = null; EMP_EDIT = null; await refresh(); toast(msg);
    } catch (err) { $('#empErr').textContent = err.message; } };
  const ec = $('#empCancel'); if (ec) ec.onclick = () => { EMP_EDIT = null; render(); };
  on('[data-emp-edit]', b => { EMP_EDIT = EMP.find(x => x.id === b.dataset.empEdit); render(); window.scrollTo(0, 0); });
  on('[data-emp-reset]', b => resetDialog(b.dataset.empReset));
  on('[data-emp-active]', b => { const id = b.dataset.empActive, v = b.dataset.v === '1'; doAct(() => api('POST', `/api/users/${encodeURIComponent(id)}`, { active: v }), v ? `${id} switched on` : `${id} switched off. They can no longer sign in.`, () => { EMP = null; }); });
}

/* ---------- start ---------- */
(async function start() {
  try { CFG = await fetch('/api/config').then(r => r.json()); } catch (e) {}
  try { await refresh(); S.recSite = me().sites[0] || 0; }
  catch (e) { if (!ST) renderLogin(); }
})();
