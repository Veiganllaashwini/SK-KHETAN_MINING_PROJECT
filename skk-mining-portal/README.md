# S.K. Khetan Group — Mining Employee Portal

A complete website for SKK mining sites:

- Each employee signs in with their **Employee ID and password**.
- There are 6 login levels: **Supervisor, Department Head (HOD), Project Manager, Site HR, Head Office HR and CEO (Mayank Khetan)**.
- Everyone except the CEO and Head Office HR sees **only their own site(s)**.
- Data is saved on the **server** in a database. Uploaded Excel files are stored in a folder.

| Part | What it does |
|---|---|
| Logins | Passwords are stored encrypted. Sign-in lasts 7 days. Accounts lock for 15 minutes after 8 wrong tries. On first sign-in, an employee must change the temporary password HR gave them. |
| Upload Excel | Supervisors upload 7 report types for their site: production, attendance, overtime, equipment, diesel, blasting and safety. The file is checked and previewed before saving. Managers can download the original file. |
| Overtime | Supervisor enters → Department Head of that department verifies → Project Manager verifies → HR accepts. Only overtime needs approval. |
| Leave | Goes only to the person's own head. Supervisor → own Dept Head. Site HR → Head Office HR. Dept Heads, PMs and Head Office HR (HODs) → **only the CEO** approves. |
| Challenges | PM raises a challenge → CEO sets the responsible person, deadline and instruction → the owner sees it on their dashboard and posts updates. The CEO can also assign work directly. |
| Employees & Logins | **Site HR** creates login IDs and passwords for its own site only. **Head Office HR** creates logins for all sites (including Site HR logins). The CEO can create any login. Passwords can be reset and accounts switched off. |
| CEO Control Tower | Production for all lines, alerts, site scorecard, challenge tracker and a full-screen **TV mode**. |

**Live vs sample:**
- **Live data:** logins, uploads, overtime, leave and challenges.
- **From your file:** production figures come from `SKK_TV_Control_Tower_15_Oct_2026`.
- **Sample data:** equipment, diesel, blasting, safety and attendance *figures* are sample numbers. They become real once we connect your Excel templates.

---

## 0. Get the code from GitHub

```bash
git clone https://github.com/<your-account>/skk-mining-portal.git
cd skk-mining-portal
npm install
npm start          # opens on http://localhost:3000
```
No Git? On the GitHub page click **Code → Download ZIP** and unzip it.

The `data/` folder (database and uploaded files) and `.env` are **not** stored in GitHub. Each installation creates its own `data/` on first start.

---

## 1. Try it on one computer (Windows)

1. Install **Node.js 24 LTS** from https://nodejs.org. Choose "LTS" and keep the default options. Node.js 22.13 or newer also works.
2. Unzip this folder, for example to `C:\skk-mining-portal`.
3. Double-click **`start-windows.bat`**. The first time, it downloads the parts it needs, which takes about 1 minute.
4. Your browser opens **http://localhost:3000**.

**Other people in the same office:**
1. Find this computer's IP address. Run `ipconfig` and look for the IPv4 Address, for example `192.168.1.25`.
2. Others open `http://192.168.1.25:3000` in their browser.
3. If they can't connect, Windows Firewall may ask to allow Node.js. Click **Allow**.

**Demo accounts** (password `Skk@2026`):

| Employee ID | Name | Login level |
|---|---|---|
| SUP-10482 | Rahul Sharma | Supervisor (Zawar) |
| DH-2031 | Anil Joshi | Dept Head — Mining Operations |
| DH-2045 | Kiran Desai | Dept Head — Mechanical |
| PM-0507 | Vikram Rathore | Project Manager (Zawar & Kayad) |
| HR-3105 | Sunita Rao | Site HR (Zawar only) |
| HR-3002 | Neha Agarwal | Head Office HR (all sites) |
| CEO-0001 | Mayank Khetan | CEO (all sites, Control Tower, TV mode) |

To stop the website, close the black window. To start again, double-click `start-windows.bat`.

Mac or Linux: run `./start-mac-linux.sh`.

---

## 2. Put it on the internet (real use)

You need a small server (VPS) with Ubuntu, such as Hostinger VPS, DigitalOcean, AWS Lightsail or Azure. Use 1 CPU, 2 GB RAM and a 40 GB disk. That is enough for 150 users and 10 sites.

Use a subdomain such as **portal.skkhetangroup.com**.

### Step A — Point the subdomain to the server
1. Go to your domain's DNS settings.
2. Add an **A record**: name `portal`, value = the server's IP address.

### Step B — Install on the server
```bash
# on the Ubuntu server
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs nginx
sudo npm install -g pm2

# copy this folder to /opt/skk-mining-portal (WinSCP or scp), then:
cd /opt/skk-mining-portal
npm install --omit=dev
cp .env.example .env        # then edit .env (see "Settings")
pm2 start ecosystem.config.js
pm2 save && pm2 startup     # restarts the portal automatically after a reboot
```

### Step C — Connect the web address and turn on HTTPS
```bash
sudo cp deploy/nginx-portal.conf /etc/nginx/sites-available/portal
sudo ln -s /etc/nginx/sites-available/portal /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d portal.skkhetangroup.com
```
Then open **https://portal.skkhetangroup.com**.

### Step D — Add "Employee Login" to skkhetangroup.com
The company website is WordPress (Elementor). Ask your web developer, IFW Web Studio, to:
- add a menu item **Employee Login**, and
- link it to `https://portal.skkhetangroup.com`.

No other change to the company website is needed.

### Using Docker instead
```bash
docker build -t skk-portal .
docker run -d --name skk-portal -p 3000:3000 -v skk-data:/app/data --env-file .env --restart unless-stopped skk-portal
```

---

## 3. Settings (`.env` file)

| Setting | Meaning | Real use |
|---|---|---|
| `PORT` | Port the website runs on | `3000` |
| `DEMO_MODE` | `true` shows the demo accounts and password on the login page | **`false`** |
| `SEED_SAMPLE` | `true` fills sample uploads, overtime, leave and challenges on the first start | **`false`** |
| `SEED_PASSWORD` | Password given to the starting accounts on the first start | Choose a strong one |
| `COOKIE_SECURE` | `true` when the site runs on https | **`true`** |
| `DATA_DIR` | Folder for the database and uploaded files | `./data` |

`SEED_SAMPLE` and `SEED_PASSWORD` only matter the first time, when the database is created.

---

## 4. Going-live checklist

1. Set up `.env` before the first start:
   - `DEMO_MODE=false`, `SEED_SAMPLE=false`, `COOKIE_SECURE=true`
   - a strong `SEED_PASSWORD`.
2. Sign in as **CEO-0001** and **HR-3002**. Change both passwords under My Profile.
3. Switch off the sample accounts you don't need under **Employees & Logins**.
4. HR adds the real employees under **Employees & Logins**, with each person's site and level. Give each person their temporary password. They must change it on first sign-in.
5. Set up a **daily backup** of the `data` folder. It holds the database `skk.db` and every uploaded Excel file. For example:
   ```bash
   # crontab -e  → copies data at 11:30 PM every night, keeps 30 days
   30 23 * * * tar czf /backup/skk-$(date +\%F).tgz -C /opt/skk-mining-portal data && find /backup -name 'skk-*.tgz' -mtime +30 -delete
   ```
6. Optional: copy the backup to Google Drive with `rclone`, so a copy is kept off the server.

### Start again with an empty portal
```bash
npm run reset -- --yes     # deletes ALL portal data
npm start                  # creates a fresh database
```

---

## 5. Folder layout

```
server.js            website server and all data rules (who can see / approve what)
src/db.js            database tables
src/seed-data.js     sites, production lines and first-run accounts
public/              the pages people see (index.html, app.js, styles.css)
data/                created on first start: skk.db + uploads/ (BACK THIS UP)
deploy/              nginx config for the server
```

## 6. Next steps
- **Connect your real Excel templates.** Send one filled sheet per report type. Each module's columns, checks and dashboard figures will then be built from your real data, replacing the sample numbers.
- **Update production automatically.** Production figures can be updated from each day's Control Tower workbook.
