// First-run data. Production lines come from SKK_TV_Control_Tower_15_Oct_2026.
// People and records below are SAMPLE entries so the portal is not empty on day one.
// Start with an empty portal by setting SEED_SAMPLE=false before the first run.

const sites = [
  { name: 'Zawar Group of Mines, Udaipur', type: 'UG' },
  { name: 'Kayad Mine, Ajmer', type: 'UG' },
  { name: 'RD Mines, Dariba', type: 'UG' },
  { name: 'Kendadih Mine, Jharkhand', type: 'UG' },
  { name: 'Thandiberi Open Cast', type: 'OC' },
  { name: 'Amli Open Cast', type: 'OC' },
  { name: 'Bicholim Mines, Goa', type: 'OC' },
  { name: 'Umarda Crusher', type: 'CR' },
  { name: 'Dungarpur Crusher', type: 'CR' }
];
const ALL = sites.map((_, i) => i);

const users = [
  { id: 'CEO-0001', name: 'Mayank Khetan', role: 'ceo', title: 'Chief Executive Officer', dept: 'Corporate Office, Udaipur', sites: ALL, reportsTo: 'Board of Directors', joined: '' },
  { id: 'HR-3002', name: 'Neha Agarwal', role: 'hr', title: 'HR Manager — Head Office', dept: 'Human Resources', sites: ALL, reportsTo: 'Mayank Khetan, CEO', joined: '2021-04-04' },
  { id: 'HR-3105', name: 'Sunita Rao', role: 'hr', title: 'Site HR — Zawar', dept: 'Human Resources', sites: [0], reportsTo: 'Neha Agarwal, HR Manager — Head Office', joined: '2022-02-01' },
  { id: 'PM-0507', name: 'Vikram Rathore', role: 'pm', title: 'Project Manager', dept: 'HZL Projects', sites: [0, 1], reportsTo: 'Mayank Khetan, CEO', joined: '2017-01-11' },
  { id: 'DH-2031', name: 'Anil Joshi', role: 'depthead', title: 'Head — Mining Operations', dept: 'Mining Operations', sites: [0], reportsTo: 'Vikram Rathore, Project Manager', joined: '2019-06-02' },
  { id: 'DH-2045', name: 'Kiran Desai', role: 'depthead', title: 'Head — Mechanical', dept: 'Mechanical', sites: [0], reportsTo: 'Vikram Rathore, Project Manager', joined: '2020-08-19' },
  { id: 'SUP-10482', name: 'Rahul Sharma', role: 'supervisor', title: 'Site Supervisor — UG Stoping', dept: 'Mining Operations', sites: [0], reportsTo: 'Anil Joshi, Head — Mining Operations', joined: '2024-03-15' },
  { id: 'SUP-10511', name: 'Suresh Patel', role: 'supervisor', title: 'Site Supervisor — Development', dept: 'Mining Operations', sites: [0], reportsTo: 'Anil Joshi, Head — Mining Operations', joined: '2022-07-01' },
  { id: 'SUP-10519', name: 'Pooja Singh', role: 'supervisor', title: 'Site Supervisor — Ore Transport', dept: 'Mining Operations', sites: [0], reportsTo: 'Anil Joshi, Head — Mining Operations', joined: '2023-01-09' },
  { id: 'SUP-10560', name: 'Arvind Gupta', role: 'supervisor', title: 'Site Supervisor — Exploration Drilling', dept: 'Mining Operations', sites: [0], reportsTo: 'Anil Joshi, Head — Mining Operations', joined: '2021-11-22' },
  { id: 'SUP-10547', name: 'Manoj Kumar', role: 'supervisor', title: 'Site Supervisor — LHD & Truck Workshop', dept: 'Mechanical', sites: [0], reportsTo: 'Kiran Desai, Head — Mechanical', joined: '2020-02-14' },
  { id: 'SUP-10533', name: 'Deepak Meena', role: 'supervisor', title: 'Site Supervisor — Drill Rigs', dept: 'Mechanical', sites: [0], reportsTo: 'Kiran Desai, Head — Mechanical', joined: '2022-09-05' },
  { id: 'SUP-10601', name: 'Hemant Joshi', role: 'supervisor', title: 'Site Supervisor — Production', dept: 'Mining Operations', sites: [1], reportsTo: 'Vikram Rathore, Project Manager', joined: '2021-07-12' },
  { id: 'SUP-10655', name: 'Lokesh Jain', role: 'supervisor', title: 'Site Supervisor — Blasting', dept: 'Mining Operations', sites: [2], reportsTo: 'Mayank Khetan, CEO', joined: '2019-10-03' },
  { id: 'SUP-10702', name: 'Kamal Singh', role: 'supervisor', title: 'Safety Officer', dept: 'Safety', sites: [4], reportsTo: 'Mayank Khetan, CEO', joined: '2023-05-20' }
];

// [category, line, uom, isFinancial, target, achieved, pctOfPace, avgPerDay, askingRate, status, siteIndex|null, daily 1..15]
const production = {
  asOf: { day: 15, days: 31, label: '15 Oct 2026', source: 'SKK_TV_Control_Tower_15_Oct_2026' },
  lines: [
    ['Dariba','RD Mines, Dariba','Blast',0,100,43,0.8887,2.8667,3.5625,'Behind',2,[6,4,1,0,3,2,2,3,4,3,3,4,2,3,3]],
    ['Kendadih','Kendadih Production','Tonne',0,13000,3260.8,0.5184,217.39,608.7,'Behind',3,[0,0,118.17,116.81,317.61,359.17,0,561.09,245.5,172,237,234.49,345.48,340.65,212.83]],
    ['Kendadih','Kendadih Development','Mtrs',0,115,13,0.2336,0.8667,6.375,'Behind',3,[1.3,0,1.3,0,1.3,1.3,0,1.3,0,0,0,1.3,2.6,2.6,0]],
    ['Exploration','Surface Exploration, Zawar','Mtr',0,3000,1465.9,1.0098,97.73,95.88,'On Track',0,[115,95.8,86.6,90.2,74.6,76.7,52.9,84,122.1,153.3,116.8,94.6,113.7,80.5,109.1]],
    ['Exploration','UG Exploration, Zawar','Mtr',0,5500,1813.3,0.6814,120.89,230.42,'Behind',0,[100.6,117,101.1,116.3,133.3,141.7,190.5,182.4,137.1,103.6,105.5,109.9,64.4,100.8,109.1]],
    ['Exploration','UG Exploration, Kayad','Mtr',0,3200,1088.45,0.703,72.56,131.97,'Behind',1,[37.2,86.3,69.6,45.9,65,58.4,95.3,67.5,83.55,62.65,95.25,96.95,70.95,66,87.9]],
    ['Exploration','Surface Exploration, RD Mines','Mtr',0,3300,632,0.3958,42.13,166.75,'Behind',2,[43.6,26.4,54.5,55.2,42.2,35.8,44,3,0,24,48,42.3,63.5,72,77.5]],
    ['Open Cast','Thandiberi','Tonne',0,90000,38821.63,0.8959,2986.28,3655.6,'Behind',4,[2563.93,3917.69,3088.17,1553.03,2821.21,2730.39,3263.52,3179.82,2204.67,2928,0,2726.08,2712.53,2141.08,2991.51]],
    ['Open Cast','Amli','Tonne',0,30000,5710.71,0.3954,439.29,1734.95,'Behind',5,[1118.37,0,0,0,0,0,606.07,0,0,0,0,1128.93,1146.29,644.86,1066.19]],
    ['Open Cast','Screen','Tonne',0,30000,19284,1.335,1483.38,765.43,'Exceeding',null,[1394,1750,427,1037,1271,1192,1261,1335,1915,236,2016,1515,1180,1108,1647]],
    ['Bicholim Mines (GOA)','Equipment Hiring','Amount',1,7500000,3243739,0.8938,216249.27,266016.31,'Behind',6,[244755,223440,201574,234281,235016,241999,244204,163538,239610,238324,236854,244571,245122,250451,null]],
    ['Bicholim Mines (GOA)','MSP','Amount',1,4500000,1783849.7,0.8192,118923.31,169759.39,'Behind',6,[64039,87907,96538,68064,38966,60962,122421,110119,135453,152143,184054,195119,246684,221380,null]],
    ['Crushers','Umarda','Tonne',0,18000,6593.02,0.757,439.53,712.94,'Behind',7,[517.01,677.95,492.41,319.38,132.25,507.37,496.38,389.69,453.73,352.62,313.7,552.73,510.22,536.47,341.11]],
    ['Crushers','Dungarpur','Tonne',0,18000,5426.98,0.6231,361.8,785.81,'Behind',8,[416.32,232.9,496.53,511.64,338.47,538.4,629.92,295.5,361.39,204.48,283.73,214.57,149.76,390.2,363.17]],
    ['Ore Transportation','Zawar Consolidation & Transportation','Tonne',0,130000,50663,0.8054,3377.53,4958.56,'Behind',0,[4679,3731,3960,4329,4035,4095,4286,4305,3296,3080,2701,2288,1643,1502,2733]],
    ['Ore Transportation','Ore Loading, Kayad','Tonne',0,65000,30444.52,0.968,2029.63,2159.72,'At Risk',1,[1620.49,2352.34,2544.47,2273.98,2198.22,2314.63,1851.33,1969.84,2318.1,2199.42,2004.05,2163.23,2434.6,2199.82,null]]
  ]
};

const Z = sites[0].name;
const sample = {
  uploads: [
    { id: 'U-1041', by: 'Suresh Patel', byId: 'SUP-10511', dept: 'Mining Operations', type: 'Daily Production Report', site: Z, file: 'Zawar_Dev_DPR_27Oct.xlsx', rows: 9, cols: 8, at: '2026-10-27T08:40', stage: 'saved' },
    { id: 'U-1040', by: 'Manoj Kumar', byId: 'SUP-10547', dept: 'Mechanical', type: 'Equipment Hours & Breakdowns', site: Z, file: 'Zawar_Fleet_26Oct.xlsx', rows: 7, cols: 9, at: '2026-10-26T21:10', stage: 'saved' },
    { id: 'U-1039', by: 'Deepak Meena', byId: 'SUP-10533', dept: 'Mechanical', type: 'Diesel (HSD) Consumption', site: Z, file: 'Zawar_HSD_26Oct.xlsx', rows: 14, cols: 7, at: '2026-10-26T20:05', stage: 'saved' },
    { id: 'U-1038', by: 'Rahul Sharma', byId: 'SUP-10482', dept: 'Mining Operations', type: 'Daily Production Report', site: Z, file: 'Zawar_Stoping_DPR_26Oct.xlsx', rows: 12, cols: 8, at: '2026-10-26T20:30', stage: 'saved' },
    { id: 'U-1037', by: 'Hemant Joshi', byId: 'SUP-10601', dept: 'Mining Operations', type: 'Daily Production Report', site: sites[1].name, file: 'Kayad_DPR_26Oct.xlsx', rows: 10, cols: 8, at: '2026-10-26T19:40', stage: 'saved' },
    { id: 'U-1036', by: 'Lokesh Jain', byId: 'SUP-10655', dept: 'Mining Operations', type: 'Blasting & Explosives Register', site: sites[2].name, file: 'Dariba_Blast_26Oct.xlsx', rows: 3, cols: 10, at: '2026-10-26T18:15', stage: 'saved' },
    { id: 'U-1035', by: 'Rahul Sharma', byId: 'SUP-10482', dept: 'Mining Operations', type: 'Overtime Sheet', site: Z, file: 'Zawar_OT_Week43.xlsx', rows: 11, cols: 6, at: '2026-10-25T19:00', stage: 'dh' },
    { id: 'U-1034', by: 'Kamal Singh', byId: 'SUP-10702', dept: 'Safety', type: 'Safety: Incidents / Near-miss / Toolbox Talk', site: sites[4].name, file: 'Thandiberi_Safety_25Oct.xlsx', rows: 6, cols: 7, at: '2026-10-25T17:30', stage: 'saved' }
  ],
  leaves: [
    { id: 'L-210', by: 'Pooja Singh', byId: 'SUP-10519', dept: 'Mining Operations', site: Z, type: 'Casual Leave', from: '2026-10-29', to: '2026-10-30', reason: 'Family function', stage: 'dh', at: '2026-10-26T09:12' },
    { id: 'L-209', by: 'Anil Joshi', byId: 'DH-2031', dept: 'Mining Operations', site: Z, type: 'Earned Leave', from: '2026-11-10', to: '2026-11-12', reason: 'Travel to hometown', stage: 'ceo', at: '2026-10-25T16:40' },
    { id: 'L-207', by: 'Deepak Meena', byId: 'SUP-10533', dept: 'Mechanical', site: Z, type: 'Casual Leave', from: '2026-11-02', to: '2026-11-02', reason: 'Personal work', stage: 'dh', at: '2026-10-26T12:00' },
    { id: 'L-204', by: 'Rahul Sharma', byId: 'SUP-10482', dept: 'Mining Operations', site: Z, type: 'Sick Leave', from: '2026-10-08', to: '2026-10-09', reason: 'Fever', stage: 'done', at: '2026-10-07T21:00' }
  ],
  ot: [
    { id: 'OT-1', sup: 'SUP-10482', supName: 'Rahul Sharma', site: Z, emp: 'EMP00123', name: 'Ramesh Kumar', dept: 'Mining Operations', date: '2026-10-22', hours: 4.0, reason: 'Mucking at 4L-12 to clear blocked drawpoint', stage: 'hr', log: [['Anil Joshi', 'Dept Head', '2026-10-23T10:05'], ['Vikram Rathore', 'Project Manager', '2026-10-24T09:40']] },
    { id: 'OT-2', sup: 'SUP-10482', supName: 'Rahul Sharma', site: Z, emp: 'EMP00124', name: 'Naresh Patel', dept: 'Mechanical', date: '2026-10-18', hours: 3.5, reason: 'LHD-02 hose replacement after shift', stage: 'done', log: [['Kiran Desai', 'Dept Head', '2026-10-19T09:00'], ['Vikram Rathore', 'Project Manager', '2026-10-19T17:20'], ['Neha Agarwal', 'HR', '2026-10-20T11:30']] },
    { id: 'OT-3', sup: 'SUP-10482', supName: 'Rahul Sharma', site: Z, emp: 'EMP00127', name: 'Vikram Singh', dept: 'Electrical', date: '2026-10-25', hours: 5.0, reason: 'Main fan cable fault at 5L', stage: 'dh', log: [] },
    { id: 'OT-4', sup: 'SUP-10482', supName: 'Rahul Sharma', site: Z, emp: 'EMP00128', name: 'Amit Verma', dept: 'Civil', date: '2026-10-15', hours: 2.5, reason: 'Sump wall repair before monsoon drain', stage: 'done', log: [['Civil Head', 'Dept Head', '2026-10-16T10:00'], ['Vikram Rathore', 'Project Manager', '2026-10-16T15:00'], ['Neha Agarwal', 'HR', '2026-10-17T12:10']] },
    { id: 'OT-5', sup: 'SUP-10482', supName: 'Rahul Sharma', site: Z, emp: 'EMP00131', name: 'Rohit Yadav', dept: 'Mining Operations', date: '2026-10-26', hours: 6.0, reason: 'Ore pass blockage clearing at 3L', stage: 'dh', log: [] },
    { id: 'OT-6', sup: 'SUP-10482', supName: 'Rahul Sharma', site: Z, emp: 'EMP00135', name: 'Sanjay Gupta', dept: 'Mechanical', date: '2026-10-26', hours: 4.5, reason: 'Jumbo #2 boom repair to restart drilling', stage: 'dh', log: [] },
    { id: 'OT-7', sup: 'SUP-10511', supName: 'Suresh Patel', site: Z, emp: 'EMP00142', name: 'Mahesh Rawat', dept: 'Mining Operations', date: '2026-10-24', hours: 3.0, reason: 'Extra development round at 6L drive', stage: 'pm', log: [['Anil Joshi', 'Dept Head', '2026-10-25T09:10']] }
  ],
  ch: [
    { id: 'C-305', title: 'Upload daily production report by 9 PM every day', site: Z, cat: 'Reporting', detail: 'Late DPRs delay the morning Control Tower. Every Zawar supervisor must upload before 9 PM.', raisedBy: 'Mayank Khetan', raisedId: 'CEO-0001', raisedRole: 'ceo', at: '2026-10-26T10:00', owner: 'SUP-10482', due: '2026-10-31', instruction: 'Upload your stoping DPR before 9 PM daily. Confirm here when it is a routine.', status: 'assigned', updates: [] },
    { id: 'C-304', title: 'Bring site attendance above 90% at all mining sites', site: 'All mining sites', cat: 'Manpower', detail: 'Several sites are below 85% crew attendance this month.', raisedBy: 'Mayank Khetan', raisedId: 'CEO-0001', raisedRole: 'ceo', at: '2026-10-24T11:00', owner: 'HR-3002', due: '2026-11-15', instruction: 'Send site-wise absentee reasons every Monday and propose a fix for the worst three sites.', status: 'progress', updates: [{ at: '2026-10-26T17:00', by: 'Neha Agarwal', text: 'Week 1 absentee report shared. Amli and Kendadih are worst.' }] },
    { id: 'C-303', title: 'Kayad 5L LHD breakdowns delaying ore loading', site: sites[1].name, cat: 'Equipment', detail: 'Ore Loading, Kayad is At Risk (97% of pace). Two LHDs had 30+ breakdown hours this month; need standby LHD or faster spares.', raisedBy: 'Vikram Rathore', raisedId: 'PM-0507', raisedRole: 'pm', at: '2026-10-27T09:30', owner: null, due: null, instruction: '', status: 'new', updates: [] },
    { id: 'C-302', title: 'Zawar ore transport fell to 1,502 T on 14 Oct', site: Z, cat: 'Ore Transport', detail: 'Truck availability is down. Plan now needs 4,959 T/day for the rest of the month to reach 1.30 lakh T.', raisedBy: 'Vikram Rathore', raisedId: 'PM-0507', raisedRole: 'pm', at: '2026-10-22T18:20', owner: 'DH-2031', due: '2026-10-31', instruction: 'Restore 4,500+ T/day. Deploy 6 additional tippers and report daily.', status: 'assigned', updates: [] },
    { id: 'C-301', title: 'UG Exploration Zawar at 68% of pace — drill rigs down', site: Z, cat: 'Production', detail: 'Two of five UG drill rigs under breakdown since 12 Oct. Balance 3,687 m.', raisedBy: 'Vikram Rathore', raisedId: 'PM-0507', raisedRole: 'pm', at: '2026-10-20T16:00', owner: 'DH-2045', due: '2026-11-05', instruction: 'Get both rigs running and arrange one hired rig. Update daily.', status: 'progress', updates: [{ at: '2026-10-24T18:00', by: 'Kiran Desai', text: 'Rig #3 repaired. Spares for rig #5 arriving 29 Oct.' }] },
    { id: 'C-298', title: 'Replace Kayad 4L dewatering pump', site: sites[1].name, cat: 'Equipment', detail: 'Water accumulating at 4L sump after pump failure.', raisedBy: 'Vikram Rathore', raisedId: 'PM-0507', raisedRole: 'pm', at: '2026-10-10T12:00', owner: 'DH-2045', due: '2026-10-20', instruction: 'Install standby pump within 10 days.', status: 'done', updates: [{ at: '2026-10-18T15:00', by: 'Kiran Desai', text: 'New 75 kW pump installed and running.' }] }
  ]
};

module.exports = { sites, users, production, sample };
