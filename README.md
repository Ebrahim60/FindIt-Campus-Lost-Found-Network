# FindIt — Integrated Frontend + Backend + SQL Server

React (Vite) frontend + Express REST API + Microsoft SQL Server.

## Requirements
- Node.js 18+
- Microsoft SQL Server 2019+ (Developer/Express) and SSMS
- SQL Server mixed-mode authentication and TCP/IP enabled (default port 1433)

## 1. Create the database
Open `database.sql` in SSMS and execute it.

**Warning:** `database.sql` drops and recreates `FindItDB` if it already exists. Back up any existing data before running it.

Optional DBMS demonstration queries are in `demo_queries.sql`. Run those after the database setup; some examples intentionally use transactions with ROLLBACK and some intentionally trigger constraint errors.

## 2. Configure backend
Copy `backend/.env.example` to `backend/.env` and set:
- `DB_SERVER`, `DB_PORT`, `DB_NAME`
- `DB_USER`, `DB_PASSWORD`
- `JWT_SECRET` (use a long random secret)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` and optionally `ADMIN_NAME`, `ADMIN_STUDENT_ID`

Create a least-privilege SQL login (recommended) and grant `db_datareader` and `db_datawriter` on `FindItDB`. Do not commit or share `backend/.env`.

## 3. Install and run backend
```bash
cd backend
npm install
npm run seed:admin
npm start
```
API: `http://localhost:5000`; health check: `http://localhost:5000/api/health`.

## 4. Install and run frontend
The integrated frontend defaults to real API mode (`VITE_DEMO_MODE=false`) and Vite proxies `/api` to `http://localhost:5000`.

```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

If your backend runs elsewhere, update `VITE_API_TARGET` in `frontend/.env` and restart Vite.

## 5. Sample accounts
Sample users inserted by `database.sql` (development only; password `Password@123`):
- ayesha@campus.edu
- tanvir@campus.edu
- nusrat@campus.edu
- rafiq@campus.edu

Admin credentials are the values configured in `backend/.env`, created/promoted by `npm run seed:admin`.

## 6. Main workflows
- Student registration/login and JWT session.
- Browse active Lost/Found reports; create, edit own open reports and delete eligible reports.
- Submit claims on Found reports; report owner or admin reviews claims.
- Approving a claim resolves the item and rejects other pending claims in one transaction.
- Admin overview, users, report moderation and claims review.
- Dashboard, insights, categories and locations are read from SQL Server.

## 7. Important behavior and limitations
- Demo/localStorage role switching is disabled in the integrated package. Student and Admin access use real accounts and database-backed authorization. This is intentional: localStorage role switching must not grant admin privileges.
- JWT is stored in `sessionStorage` by the frontend; logging out or closing the browser session removes the session.
- Item images/uploads, email notifications, pagination, rate limiting and refresh tokens are not included in this project.
- SQL Server must be running and reachable for database-backed features. The code cannot be fully end-to-end tested without a configured SQL Server instance.
- The backend `.env` is intentionally excluded from this archive because it contains secrets. Use `.env.example` as the template.
