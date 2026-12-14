// First-run data. Production lines come from SKK_TV_Control_Tower_15_Oct_2026.
// People and records below are SAMPLE entries so the portal is not empty on day one.
// Start with an empty portal by setting SEED_SAMPLE=false before the first run.

const sites = [
  {
    "name": "RD Mines, Dariba",
    "type": "UG"
  },
  {
    "name": "Kendadih",
    "type": "UG"
  },
  {
    "name": "Surface Exploration, Zawar",
    "type": "UG"
  },
  {
    "name": "Surface Exploration, RD Mines",
    "type": "UG"
  },
  {
    "name": "UG Exploration, Zawar",
    "type": "UG"
  },
  {
    "name": "UG Exploration, Kayad",
    "type": "UG"
  },
  {
    "name": "Thandiberi",
    "type": "OC"
  },
  {
    "name": "Amli",
    "type": "OC"
  },
  {
    "name": "Screen",
    "type": "OC"
  },
  {
    "name": "Bicholim Mines (GOA)",
    "type": "OC"
  },
  {
    "name": "Umarda",
    "type": "CR"
  },
  {
    "name": "Pali",
    "type": "CR"
  },
  {
    "name": "Dungarpur",
    "type": "CR"
  },
  {
    "name": "Bulkers Movement",
    "type": "OC"
  },
  {
    "name": "Trailors Movement",
    "type": "OC"
  },
  {
    "name": "Zawar Consolidation & Transportation",
    "type": "UG"
  },
  {
    "name": "Ore Loading, Kayad",
    "type": "UG"
  }
];
const ALL = sites.map((_, i) => i);

const users = [
  {
    "id": "CEO-0001",
    "name": "Aarav Khetan",
    "role": "ceo",
    "title": "Chief Executive Officer",
    "dept": "Corporate Office",
    "sites": [
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      12,
      13,
      14,
      15,
      16
    ],
    "reportsTo": "Board of Directors",
    "joined": ""
  },
  {
    "id": "HR-3001",
    "name": "Riya Mehta",
    "role": "hr",
    "title": "Head Office HR",
    "dept": "Human Resources",
    "sites": [
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      12,
      13,
      14,
      15,
      16
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2022-04-01"
  },
  {
    "id": "PM-5001",
    "name": "Aarav Singh",
    "role": "pm",
    "title": "Project Manager — RD Mines, Dariba",
    "dept": "Project Management",
    "sites": [
      0
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2001",
    "name": "Aditya Verma",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      0
    ],
    "reportsTo": "Aarav Singh, PM-5001",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10001",
    "name": "Rahul Mehta",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      0
    ],
    "reportsTo": "Aditya Verma, DH-2001",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2002",
    "name": "Vihaan Joshi",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      0
    ],
    "reportsTo": "Aarav Singh, PM-5001",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10002",
    "name": "Suresh Iyer",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      0
    ],
    "reportsTo": "Vihaan Joshi, DH-2002",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2003",
    "name": "Arjun Nair",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      0
    ],
    "reportsTo": "Aarav Singh, PM-5001",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10003",
    "name": "Pooja Jain",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      0
    ],
    "reportsTo": "Arjun Nair, DH-2003",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5002",
    "name": "Vivaan Rao",
    "role": "pm",
    "title": "Project Manager — Kendadih",
    "dept": "Project Management",
    "sites": [
      1
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2004",
    "name": "Vihaan Joshi",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      1
    ],
    "reportsTo": "Vivaan Rao, PM-5002",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10004",
    "name": "Suresh Iyer",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      1
    ],
    "reportsTo": "Vihaan Joshi, DH-2004",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2005",
    "name": "Arjun Nair",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      1
    ],
    "reportsTo": "Vivaan Rao, PM-5002",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10005",
    "name": "Pooja Jain",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      1
    ],
    "reportsTo": "Arjun Nair, DH-2005",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2006",
    "name": "Sai Das",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      1
    ],
    "reportsTo": "Vivaan Rao, PM-5002",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10006",
    "name": "Arvind Mishra",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      1
    ],
    "reportsTo": "Sai Das, DH-2006",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5003",
    "name": "Aditya Gupta",
    "role": "pm",
    "title": "Project Manager — Surface Exploration, Zawar",
    "dept": "Project Management",
    "sites": [
      2
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2007",
    "name": "Arjun Nair",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      2
    ],
    "reportsTo": "Aditya Gupta, PM-5003",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10007",
    "name": "Pooja Jain",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      2
    ],
    "reportsTo": "Arjun Nair, DH-2007",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2008",
    "name": "Sai Das",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      2
    ],
    "reportsTo": "Aditya Gupta, PM-5003",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10008",
    "name": "Arvind Mishra",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      2
    ],
    "reportsTo": "Sai Das, DH-2008",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2009",
    "name": "Reyansh Mehta",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      2
    ],
    "reportsTo": "Aditya Gupta, PM-5003",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10009",
    "name": "Manoj Kulkarni",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      2
    ],
    "reportsTo": "Reyansh Mehta, DH-2009",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5004",
    "name": "Vihaan Verma",
    "role": "pm",
    "title": "Project Manager — Surface Exploration, RD Mines",
    "dept": "Project Management",
    "sites": [
      3
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2010",
    "name": "Sai Das",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      3
    ],
    "reportsTo": "Vihaan Verma, PM-5004",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10010",
    "name": "Arvind Mishra",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      3
    ],
    "reportsTo": "Sai Das, DH-2010",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2011",
    "name": "Reyansh Mehta",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      3
    ],
    "reportsTo": "Vihaan Verma, PM-5004",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10011",
    "name": "Manoj Kulkarni",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      3
    ],
    "reportsTo": "Reyansh Mehta, DH-2011",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2012",
    "name": "Ayaan Iyer",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      3
    ],
    "reportsTo": "Vihaan Verma, PM-5004",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10012",
    "name": "Deepak Chauhan",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      3
    ],
    "reportsTo": "Ayaan Iyer, DH-2012",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5005",
    "name": "Arjun Joshi",
    "role": "pm",
    "title": "Project Manager — UG Exploration, Zawar",
    "dept": "Project Management",
    "sites": [
      4
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2013",
    "name": "Reyansh Mehta",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      4
    ],
    "reportsTo": "Arjun Joshi, PM-5005",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10013",
    "name": "Manoj Kulkarni",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      4
    ],
    "reportsTo": "Reyansh Mehta, DH-2013",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2014",
    "name": "Ayaan Iyer",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      4
    ],
    "reportsTo": "Arjun Joshi, PM-5005",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10014",
    "name": "Deepak Chauhan",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      4
    ],
    "reportsTo": "Ayaan Iyer, DH-2014",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2015",
    "name": "Krishna Jain",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      4
    ],
    "reportsTo": "Arjun Joshi, PM-5005",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10015",
    "name": "Kiran Sharma",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      4
    ],
    "reportsTo": "Krishna Jain, DH-2015",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5006",
    "name": "Sai Nair",
    "role": "pm",
    "title": "Project Manager — UG Exploration, Kayad",
    "dept": "Project Management",
    "sites": [
      5
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2016",
    "name": "Ayaan Iyer",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      5
    ],
    "reportsTo": "Sai Nair, PM-5006",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10016",
    "name": "Deepak Chauhan",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      5
    ],
    "reportsTo": "Ayaan Iyer, DH-2016",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2017",
    "name": "Krishna Jain",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      5
    ],
    "reportsTo": "Sai Nair, PM-5006",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10017",
    "name": "Kiran Sharma",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      5
    ],
    "reportsTo": "Krishna Jain, DH-2017",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2018",
    "name": "Ishaan Mishra",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      5
    ],
    "reportsTo": "Sai Nair, PM-5006",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10018",
    "name": "Lokesh Reddy",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      5
    ],
    "reportsTo": "Ishaan Mishra, DH-2018",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5007",
    "name": "Reyansh Das",
    "role": "pm",
    "title": "Project Manager — Thandiberi",
    "dept": "Project Management",
    "sites": [
      6
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2019",
    "name": "Krishna Jain",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      6
    ],
    "reportsTo": "Reyansh Das, PM-5007",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10019",
    "name": "Kiran Sharma",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      6
    ],
    "reportsTo": "Krishna Jain, DH-2019",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2020",
    "name": "Ishaan Mishra",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      6
    ],
    "reportsTo": "Reyansh Das, PM-5007",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10020",
    "name": "Lokesh Reddy",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      6
    ],
    "reportsTo": "Ishaan Mishra, DH-2020",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2021",
    "name": "Shaurya Kulkarni",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      6
    ],
    "reportsTo": "Reyansh Das, PM-5007",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10021",
    "name": "Kamal Patel",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      6
    ],
    "reportsTo": "Shaurya Kulkarni, DH-2021",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5008",
    "name": "Ayaan Mehta",
    "role": "pm",
    "title": "Project Manager — Amli",
    "dept": "Project Management",
    "sites": [
      7
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2022",
    "name": "Ishaan Mishra",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      7
    ],
    "reportsTo": "Ayaan Mehta, PM-5008",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10022",
    "name": "Lokesh Reddy",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      7
    ],
    "reportsTo": "Ishaan Mishra, DH-2022",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2023",
    "name": "Shaurya Kulkarni",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      7
    ],
    "reportsTo": "Ayaan Mehta, PM-5008",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10023",
    "name": "Kamal Patel",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      7
    ],
    "reportsTo": "Shaurya Kulkarni, DH-2023",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2024",
    "name": "Atharv Chauhan",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      7
    ],
    "reportsTo": "Ayaan Mehta, PM-5008",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10024",
    "name": "Neha Kumar",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      7
    ],
    "reportsTo": "Atharv Chauhan, DH-2024",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5009",
    "name": "Krishna Iyer",
    "role": "pm",
    "title": "Project Manager — Screen",
    "dept": "Project Management",
    "sites": [
      8
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2025",
    "name": "Shaurya Kulkarni",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      8
    ],
    "reportsTo": "Krishna Iyer, PM-5009",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10025",
    "name": "Kamal Patel",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      8
    ],
    "reportsTo": "Shaurya Kulkarni, DH-2025",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2026",
    "name": "Atharv Chauhan",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      8
    ],
    "reportsTo": "Krishna Iyer, PM-5009",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10026",
    "name": "Neha Kumar",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      8
    ],
    "reportsTo": "Atharv Chauhan, DH-2026",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2027",
    "name": "Dhruv Sharma",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      8
    ],
    "reportsTo": "Krishna Iyer, PM-5009",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10027",
    "name": "Anil Singh",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      8
    ],
    "reportsTo": "Dhruv Sharma, DH-2027",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5010",
    "name": "Ishaan Jain",
    "role": "pm",
    "title": "Project Manager — Bicholim Mines (GOA)",
    "dept": "Project Management",
    "sites": [
      9
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2028",
    "name": "Atharv Chauhan",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      9
    ],
    "reportsTo": "Ishaan Jain, PM-5010",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10028",
    "name": "Neha Kumar",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      9
    ],
    "reportsTo": "Atharv Chauhan, DH-2028",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2029",
    "name": "Dhruv Sharma",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      9
    ],
    "reportsTo": "Ishaan Jain, PM-5010",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10029",
    "name": "Anil Singh",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      9
    ],
    "reportsTo": "Dhruv Sharma, DH-2029",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2030",
    "name": "Kabir Reddy",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      9
    ],
    "reportsTo": "Ishaan Jain, PM-5010",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10030",
    "name": "Priya Rao",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      9
    ],
    "reportsTo": "Kabir Reddy, DH-2030",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5011",
    "name": "Shaurya Mishra",
    "role": "pm",
    "title": "Project Manager — Umarda",
    "dept": "Project Management",
    "sites": [
      10
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2031",
    "name": "Dhruv Sharma",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      10
    ],
    "reportsTo": "Shaurya Mishra, PM-5011",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10031",
    "name": "Anil Singh",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      10
    ],
    "reportsTo": "Dhruv Sharma, DH-2031",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2032",
    "name": "Kabir Reddy",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      10
    ],
    "reportsTo": "Shaurya Mishra, PM-5011",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10032",
    "name": "Priya Rao",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      10
    ],
    "reportsTo": "Kabir Reddy, DH-2032",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2033",
    "name": "Rudra Patel",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      10
    ],
    "reportsTo": "Shaurya Mishra, PM-5011",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10033",
    "name": "Rohan Gupta",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      10
    ],
    "reportsTo": "Rudra Patel, DH-2033",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5012",
    "name": "Atharv Kulkarni",
    "role": "pm",
    "title": "Project Manager — Pali",
    "dept": "Project Management",
    "sites": [
      11
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2034",
    "name": "Kabir Reddy",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      11
    ],
    "reportsTo": "Atharv Kulkarni, PM-5012",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10034",
    "name": "Priya Rao",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      11
    ],
    "reportsTo": "Kabir Reddy, DH-2034",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2035",
    "name": "Rudra Patel",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      11
    ],
    "reportsTo": "Atharv Kulkarni, PM-5012",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10035",
    "name": "Rohan Gupta",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      11
    ],
    "reportsTo": "Rudra Patel, DH-2035",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2036",
    "name": "Anay Kumar",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      11
    ],
    "reportsTo": "Atharv Kulkarni, PM-5012",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10036",
    "name": "Meena Verma",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      11
    ],
    "reportsTo": "Anay Kumar, DH-2036",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5013",
    "name": "Dhruv Chauhan",
    "role": "pm",
    "title": "Project Manager — Dungarpur",
    "dept": "Project Management",
    "sites": [
      12
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2037",
    "name": "Rudra Patel",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      12
    ],
    "reportsTo": "Dhruv Chauhan, PM-5013",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10037",
    "name": "Rohan Gupta",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      12
    ],
    "reportsTo": "Rudra Patel, DH-2037",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2038",
    "name": "Anay Kumar",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      12
    ],
    "reportsTo": "Dhruv Chauhan, PM-5013",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10038",
    "name": "Meena Verma",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      12
    ],
    "reportsTo": "Anay Kumar, DH-2038",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2039",
    "name": "Ritvik Singh",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      12
    ],
    "reportsTo": "Dhruv Chauhan, PM-5013",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10039",
    "name": "Vikram Joshi",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      12
    ],
    "reportsTo": "Ritvik Singh, DH-2039",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5014",
    "name": "Kabir Sharma",
    "role": "pm",
    "title": "Project Manager — Bulkers Movement",
    "dept": "Project Management",
    "sites": [
      13
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2040",
    "name": "Anay Kumar",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      13
    ],
    "reportsTo": "Kabir Sharma, PM-5014",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10040",
    "name": "Meena Verma",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      13
    ],
    "reportsTo": "Anay Kumar, DH-2040",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2041",
    "name": "Ritvik Singh",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      13
    ],
    "reportsTo": "Kabir Sharma, PM-5014",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10041",
    "name": "Vikram Joshi",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      13
    ],
    "reportsTo": "Ritvik Singh, DH-2041",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2042",
    "name": "Aarav Rao",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      13
    ],
    "reportsTo": "Kabir Sharma, PM-5014",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10042",
    "name": "Nitin Nair",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      13
    ],
    "reportsTo": "Aarav Rao, DH-2042",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5015",
    "name": "Rudra Reddy",
    "role": "pm",
    "title": "Project Manager — Trailors Movement",
    "dept": "Project Management",
    "sites": [
      14
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2043",
    "name": "Ritvik Singh",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      14
    ],
    "reportsTo": "Rudra Reddy, PM-5015",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10043",
    "name": "Vikram Joshi",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      14
    ],
    "reportsTo": "Ritvik Singh, DH-2043",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2044",
    "name": "Aarav Rao",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      14
    ],
    "reportsTo": "Rudra Reddy, PM-5015",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10044",
    "name": "Nitin Nair",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      14
    ],
    "reportsTo": "Aarav Rao, DH-2044",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2045",
    "name": "Vivaan Gupta",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      14
    ],
    "reportsTo": "Rudra Reddy, PM-5015",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10045",
    "name": "Divya Das",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      14
    ],
    "reportsTo": "Vivaan Gupta, DH-2045",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5016",
    "name": "Anay Patel",
    "role": "pm",
    "title": "Project Manager — Zawar Consolidation & Transportation",
    "dept": "Project Management",
    "sites": [
      15
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2046",
    "name": "Aarav Rao",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      15
    ],
    "reportsTo": "Anay Patel, PM-5016",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10046",
    "name": "Nitin Nair",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      15
    ],
    "reportsTo": "Aarav Rao, DH-2046",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2047",
    "name": "Vivaan Gupta",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      15
    ],
    "reportsTo": "Anay Patel, PM-5016",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10047",
    "name": "Divya Das",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      15
    ],
    "reportsTo": "Vivaan Gupta, DH-2047",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2048",
    "name": "Aditya Verma",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      15
    ],
    "reportsTo": "Anay Patel, PM-5016",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10048",
    "name": "Rahul Mehta",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      15
    ],
    "reportsTo": "Aditya Verma, DH-2048",
    "joined": "2023-04-01"
  },
  {
    "id": "PM-5017",
    "name": "Ritvik Kumar",
    "role": "pm",
    "title": "Project Manager — Ore Loading, Kayad",
    "dept": "Project Management",
    "sites": [
      16
    ],
    "reportsTo": "Aarav Khetan, CEO",
    "joined": "2020-04-01"
  },
  {
    "id": "DH-2049",
    "name": "Vivaan Gupta",
    "role": "depthead",
    "title": "Department Head — Electrical",
    "dept": "Electrical",
    "sites": [
      16
    ],
    "reportsTo": "Ritvik Kumar, PM-5017",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10049",
    "name": "Divya Das",
    "role": "supervisor",
    "title": "Site Supervisor — Electrical",
    "dept": "Electrical",
    "sites": [
      16
    ],
    "reportsTo": "Vivaan Gupta, DH-2049",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2050",
    "name": "Aditya Verma",
    "role": "depthead",
    "title": "Department Head — Mechanical",
    "dept": "Mechanical",
    "sites": [
      16
    ],
    "reportsTo": "Ritvik Kumar, PM-5017",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10050",
    "name": "Rahul Mehta",
    "role": "supervisor",
    "title": "Site Supervisor — Mechanical",
    "dept": "Mechanical",
    "sites": [
      16
    ],
    "reportsTo": "Aditya Verma, DH-2050",
    "joined": "2023-04-01"
  },
  {
    "id": "DH-2051",
    "name": "Vihaan Joshi",
    "role": "depthead",
    "title": "Department Head — Mining",
    "dept": "Mining",
    "sites": [
      16
    ],
    "reportsTo": "Ritvik Kumar, PM-5017",
    "joined": "2021-04-01"
  },
  {
    "id": "SUP-10051",
    "name": "Suresh Iyer",
    "role": "supervisor",
    "title": "Site Supervisor — Mining",
    "dept": "Mining",
    "sites": [
      16
    ],
    "reportsTo": "Vihaan Joshi, DH-2051",
    "joined": "2023-04-01"
  }
];

// [category, line, uom, isFinancial, target, achieved, pctOfPace, avgPerDay, askingRate, status, siteIndex|null, daily 1..15]
const production = {
  asOf: { day: 15, days: 31, label: '15 Oct 2026', source: 'SKK_TV_Control_Tower_15_Oct_2026' },
  lines: [
    ['Dariba','RD Mines, Dariba','Blast',0,100,43,0.8887,2.8667,3.5625,'Behind',0,[6,4,1,0,3,2,2,3,4,3,3,4,2,3,3]],
    ['Kendadih','Kendadih Production','Tonne',0,13000,3260.8,0.5184,217.39,608.7,'Behind',1,[0,0,118.17,116.81,317.61,359.17,0,561.09,245.5,172,237,234.49,345.48,340.65,212.83]],
    ['Kendadih','Kendadih Development','Mtrs',0,115,13,0.2336,0.8667,6.375,'Behind',1,[1.3,0,1.3,0,1.3,1.3,0,1.3,0,0,0,1.3,2.6,2.6,0]],
    ['Exploration','Surface Exploration, Zawar','Mtr',0,3000,1465.9,1.0098,97.73,95.88,'On Track',2,[115,95.8,86.6,90.2,74.6,76.7,52.9,84,122.1,153.3,116.8,94.6,113.7,80.5,109.1]],
    ['Exploration','UG Exploration, Zawar','Mtr',0,5500,1813.3,0.6814,120.89,230.42,'Behind',4,[100.6,117,101.1,116.3,133.3,141.7,190.5,182.4,137.1,103.6,105.5,109.9,64.4,100.8,109.1]],
    ['Exploration','UG Exploration, Kayad','Mtr',0,3200,1088.45,0.703,72.56,131.97,'Behind',5,[37.2,86.3,69.6,45.9,65,58.4,95.3,67.5,83.55,62.65,95.25,96.95,70.95,66,87.9]],
    ['Exploration','Surface Exploration, RD Mines','Mtr',0,3300,632,0.3958,42.13,166.75,'Behind',3,[43.6,26.4,54.5,55.2,42.2,35.8,44,3,0,24,48,42.3,63.5,72,77.5]],
    ['Open Cast','Thandiberi','Tonne',0,90000,38821.63,0.8959,2986.28,3655.6,'Behind',6,[2563.93,3917.69,3088.17,1553.03,2821.21,2730.39,3263.52,3179.82,2204.67,2928,0,2726.08,2712.53,2141.08,2991.51]],
    ['Open Cast','Amli','Tonne',0,30000,5710.71,0.3954,439.29,1734.95,'Behind',7,[1118.37,0,0,0,0,0,606.07,0,0,0,0,1128.93,1146.29,644.86,1066.19]],
    ['Open Cast','Screen','Tonne',0,30000,19284,1.335,1483.38,765.43,'Exceeding',8,[1394,1750,427,1037,1271,1192,1261,1335,1915,236,2016,1515,1180,1108,1647]],
    ['Bicholim Mines (GOA)','Equipment Hiring','Amount',1,7500000,3243739,0.8938,216249.27,266016.31,'Behind',9,[244755,223440,201574,234281,235016,241999,244204,163538,239610,238324,236854,244571,245122,250451,null]],
    ['Bicholim Mines (GOA)','MSP','Amount',1,4500000,1783849.7,0.8192,118923.31,169759.39,'Behind',9,[64039,87907,96538,68064,38966,60962,122421,110119,135453,152143,184054,195119,246684,221380,null]],
    ['Crushers','Umarda','Tonne',0,18000,6593.02,0.757,439.53,712.94,'Behind',10,[517.01,677.95,492.41,319.38,132.25,507.37,496.38,389.69,453.73,352.62,313.7,552.73,510.22,536.47,341.11]],
    ['Crushers','Dungarpur','Tonne',0,18000,5426.98,0.6231,361.8,785.81,'Behind',12,[416.32,232.9,496.53,511.64,338.47,538.4,629.92,295.5,361.39,204.48,283.73,214.57,149.76,390.2,363.17]],
    ['Ore Transportation','Zawar Consolidation & Transportation','Tonne',0,130000,50663,0.8054,3377.53,4958.56,'Behind',15,[4679,3731,3960,4329,4035,4095,4286,4305,3296,3080,2701,2288,1643,1502,2733]],
    ['Ore Transportation','Ore Loading, Kayad','Tonne',0,65000,30444.52,0.968,2029.63,2159.72,'At Risk',16,[1620.49,2352.34,2544.47,2273.98,2198.22,2314.63,1851.33,1969.84,2318.1,2199.42,2004.05,2163.23,2434.6,2199.82,null]]
  ]
};

const Z = sites[0].name;
const sample = { uploads: [], leaves: [], ot: [], ch: [] };

module.exports = { sites, users, production, sample };
