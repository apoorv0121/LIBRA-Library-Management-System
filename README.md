# LIBRA — Library Management System

A full-stack Library Management System built with Node.js, Express, MongoDB, Mongoose, vanilla HTML/CSS/JavaScript, JWT authentication and role-based authorization.

## Features

- Student registration and login; passwords hashed with bcrypt.
- JWT-protected API endpoints and server-side role checks.
- Admin-only book creation, editing and deletion.
- Book catalogue with search, category filter and pagination.
- Students can borrow available books and return their own loans.
- 14-day loan period, availability tracking and borrowing history.
- Admin dashboard statistics, including overdue loans.
- Input validation, centralized errors, Helmet, rate limiting and request logging.
- Responsive frontend served by Express.

## Requirements

- Node.js 18 or newer
- MongoDB Community Server or a MongoDB Atlas database
- npm

## Setup

1. Extract the project folder and open a terminal in it.
2. Install packages:

   ```bash
   npm install
   ```

3. Create your environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell use `Copy-Item .env.example .env`.

4. Edit `.env` and set `MONGODB_URI` and a long, random `JWT_SECRET`.
5. Start MongoDB locally, or use your Atlas connection string.
6. Run the application:

   ```bash
   npm run dev
   ```

7. Open http://localhost:5000.

## Create an administrator

Public registration deliberately always creates a `student`. Do not allow users to select their own role.

After registering your own account, promote it through the MongoDB shell or Compass using a trusted database-owner account:

```javascript
use libra
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
)
```

Sign out and sign back in to refresh the role in the session. Never expose database credentials or an admin-creation endpoint publicly.

## REST API

All protected routes require:

`Authorization: Bearer <JWT>`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Register student |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Authenticated | Current user |
| GET | `/api/books` | Authenticated | List/search books |
| GET | `/api/books/:id` | Authenticated | Book details |
| POST | `/api/books` | Admin | Add book |
| PUT | `/api/books/:id` | Admin | Update book |
| DELETE | `/api/books/:id` | Admin | Delete book |
| POST | `/api/loans/borrow/:bookId` | Student | Borrow book |
| PATCH | `/api/loans/:loanId/return` | Owner or Admin | Return book |
| GET | `/api/loans/my` | Authenticated | Loan history |
| GET | `/api/loans/stats` | Admin | Dashboard statistics |

List query parameters: `q`, `category`, `page`, `limit`. Maximum page size is 50.

## Example request bodies

Register:

```json
{ "name": "Apoorv", "email": "student@example.com", "password": "StrongPass123" }
```

Add book (admin):

```json
{
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "isbn": "9780132350884",
  "category": "Programming",
  "description": "A practical software craftsmanship book.",
  "totalCopies": 4
}
```

## Testing

Run:

```bash
npm test
npm run check
```

The included automated tests validate project metadata and role constraints. For full integration testing, start MongoDB and the server, then exercise the API flows in the checklist below or import the endpoint list into Postman.

### Manual end-to-end test checklist

- [ ] Health endpoint returns `{ "status": "ok" }`.
- [ ] Register a student; verify a JWT is returned.
- [ ] Try registering the same email; expect HTTP 409.
- [ ] Login with correct credentials; expect HTTP 200.
- [ ] Login with incorrect credentials; expect HTTP 401.
- [ ] Call `/api/auth/me` without a token; expect HTTP 401.
- [ ] Promote a test account to admin using the database-owner procedure.
- [ ] As admin, create, update and delete a book.
- [ ] As student, attempt admin-only book creation; expect HTTP 403.
- [ ] Search and paginate the catalogue.
- [ ] Borrow a book; available copies should decrease by one.
- [ ] Attempt to borrow the same book twice; expect HTTP 409.
- [ ] Return the loan; available copies should increase by one.
- [ ] Verify a student cannot return another student's loan.
- [ ] Verify a book with an active loan cannot be deleted.
- [ ] Verify dashboard statistics as admin.

## Folder structure

```text
LIBRA/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── Book.js
│   │   ├── Loan.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── bookRoutes.js
│   │   └── loanRoutes.js
│   ├── utils/
│   │   └── token.js
│   └── app.js
├── tests/
│   └── health.test.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## Important implementation notes

- This project uses JWT bearer tokens stored in browser local storage for a straightforward academic demo. For a production deployment, prefer secure, HttpOnly, SameSite cookies and add CSRF protection as appropriate.
- Admin promotion is intentionally a database-owner operation; the public registration API cannot assign admin privileges.
- Configure a production origin instead of permissive CORS, use HTTPS, rotate secrets and add backups before deployment.
- Loan creation updates book inventory atomically. For strict multi-document consistency under high concurrency, use MongoDB transactions on a replica set.
## Screenshots
<img width="1901" height="932" alt="Screenshot 2026-11-27 211010" src="https://github.com/user-attachments/assets/1847ae5b-e99e-43e5-a2c6-269c2b6715e1" />
<img width="1917" height="920" alt="Screenshot 2026-11-27 211021" src="https://github.com/user-attachments/assets/2fc857c1-ec08-4c13-81ef-3e28f0969818" />
<img width="1635" height="918" alt="Screenshot 2026-11-27 211118" src="https://github.com/user-attachments/assets/14542e80-aef2-43c3-8a6a-5ea41385c7b7" />
<img width="1915" height="925" alt="Screenshot 2026-11-27 211105" src="https://github.com/user-attachments/assets/04b9224f-21bf-40e9-bcf2-13b038618aaa" />

