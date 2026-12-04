# COMP 3123 Assignment 2 – Employee Management (MERN)

**Student ID:** 101577027

A full-stack MERN app. The **React** frontend (Vite, react-router-dom, Axios) talks to a secured **Node.js / Express** REST API (from Assignment 1, updated). The API stores data in **MongoDB** through Mongoose. Users sign up, log in with a JWT, and manage **their own** employees: list, search, add, view, update and delete, each with an optional profile picture. All of it runs with one command through **Docker Compose**: MongoDB, mongo-express, the backend and the frontend.

---

## 1. Architecture

```
 Browser (React SPA, http://localhost:8080)
     │  Axios  ─  Authorization: Bearer <JWT>
     │  JSON / multipart/form-data           CORS: only CORS_ORIGIN allowed
     ▼
 Express API (http://localhost:3000)
     │  helmet · cors · rate-limit · express-validator · multer · JWT auth · logger
     │  /api/v1/user/*   /api/v1/emp/*   /uploads/*   /health
     ▼
 MongoDB (service "mongo", db comp3123_assignment2)  ◄── mongo-express UI (http://localhost:8081)
```

* The frontend **never** connects to MongoDB. Only the backend does.
* Profile pictures are saved under `backend/uploads/` (a Docker volume) and served by `express.static` at `/uploads/<random-name>`. MongoDB stores only the path, in `profile_picture`.

### Project structure

```
101577027_comp3123_assignment2_reactjs/
├── docker-compose.yml        # mongo, mongo-express, backend, frontend
├── .env.example              # variables used by docker-compose
├── postman/                  # updated Postman collection
├── backend/
│   ├── Dockerfile  .env.example  server.js  app.js
│   ├── config/       env.js (env vars), db.js (Mongo connection)
│   ├── models/       User.js, Employee.js
│   ├── routes/       userRoutes.js, employeeRoutes.js
│   ├── controllers/  userController.js, employeeController.js
│   ├── middleware/   auth.js, upload.js, validate.js, rateLimiters.js, errorHandler.js
│   ├── validators/   userValidators.js, employeeValidators.js
│   ├── utils/        logger.js, fileStorage.js, ApiError.js
│   ├── uploads/      stored profile pictures (git-ignored)
│   └── logs/         app.log, access.log (git-ignored)
└── frontend/
    ├── Dockerfile  nginx.conf  .env.example  vite.config.js
    └── src/
        ├── api/         client.js (shared Axios instance + interceptors), authApi.js, employeeApi.js
        ├── context/     AuthContext.jsx (session), ToastContext.jsx (notifications)
        ├── components/  Navbar, RouteGuards, EmployeeForm, Avatar, ConfirmDialog, Feedback
        ├── hooks/       useEmployee.js
        ├── pages/       Login, Signup, EmployeeList, AddEmployee, EmployeeDetails, EditEmployee, NotFound
        └── utils/       session.js, validation.js, errors.js, format.js
```

---

## 2. Installation and running

### Option A – Docker Compose (recommended)

Requires Docker Desktop.

```bash
git clone https://github.com/smores1337/101577027_comp3123_assignment2_reactjs.git
cd 101577027_comp3123_assignment2_reactjs
cp .env.example .env          # then edit JWT_SECRET and MONGO_EXPRESS_PASSWORD
docker compose up --build
```

| Service        | URL                          |
|----------------|------------------------------|
| React app      | http://localhost:8080        |
| Backend API    | http://localhost:3000        |
| Health check   | http://localhost:3000/health |
| mongo-express  | http://localhost:8081 (login from `.env`) |

MongoDB is **not** published to the host. Only the backend and mongo-express reach it, over the Compose network at `mongodb://mongo:27017/comp3123_assignment2`.

Stop with `docker compose down`. Add `-v` to also delete the database and uploaded pictures.

### Option B – Run locally without Docker

Requires Node 20+ and a MongoDB running on `localhost:27017`.

```bash
# backend
cd backend
cp .env.example .env          # set JWT_SECRET; CORS_ORIGIN=http://localhost:5173
npm install
npm run dev                   # http://localhost:3000

# frontend (second terminal)
cd frontend
cp .env.example .env          # VITE_API_BASE_URL=http://localhost:3000
npm install
npm run dev                   # http://localhost:5173
```

### Running the API tests

Import `postman/COMP3123_Assignment2.postman_collection.json` into Postman. Run the folders in order: Health → User → Employees → Security & Ownership → Rate limit. For the upload requests, choose an image (or a `.txt` for the rejection test) in the `profile_picture` form-data field.

### Sample test credentials (non-sensitive, for marking)

Create these through the Sign up page, or by running the Postman "Signup" requests:

| User | Username     | Email              | Password      |
|------|--------------|--------------------|---------------|
| A    | `alice_demo` | alice@example.com  | `Password123` |
| B    | `bob_demo`   | bob@example.com    | `Password123` |

---

## 3. Configuration (environment variables)

No real secrets are committed. Each `.env.example` lists the variables, and the real `.env` files are git-ignored.

**Root `.env`** (read by `docker-compose.yml`)

| Variable | Purpose |
|---|---|
| `JWT_SECRET` | Secret used to sign JWTs (required) |
| `JWT_EXPIRES_IN` | Token lifetime, default `1h` |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated. Default `http://localhost:8080` |
| `VITE_API_BASE_URL` | Backend URL baked into the React build. Default `http://localhost:3000` |
| `AUTH_RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_WINDOW_MIN` | Login/signup limit. Default 10 requests per 15 min per IP |
| `API_RATE_LIMIT_MAX` | Limit for all other `/api` requests. Default 300 per 15 min per IP |
| `MONGO_EXPRESS_USER` / `MONGO_EXPRESS_PASSWORD` | Basic-auth login for mongo-express |

**`backend/.env`** (local run): `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, the rate-limit variables, `NODE_ENV`. In Docker these are set by Compose, and `MONGODB_URI` uses the service name `mongo`.

**`frontend/.env`**: `VITE_API_BASE_URL`. All `VITE_*` values are visible in the browser, so no secrets go here.

---

## 4. API reference

Base URL: `http://localhost:3000`. Errors always have the shape `{ "status": false, "message": "...", "errors"?: [{ "field", "message" }] }`.

| # | Method | Endpoint | Auth | Success | Description |
|---|--------|----------|------|---------|-------------|
| 1 | POST | `/api/v1/user/signup` | – | 201 | Register `{ username, email, password }` |
| 2 | POST | `/api/v1/user/login` | – | 200 | `{ username, password }` **or** `{ email, password }` → `{ jwt_token, user }` |
| 3 | GET | `/api/v1/emp/employees` | JWT | 200 | The caller's employees |
| 4 | POST | `/api/v1/emp/employees` | JWT | 201 | Create an employee (JSON or multipart with `profile_picture`) |
| 5 | GET | `/api/v1/emp/employees/{eid}` | JWT | 200 | One owned employee |
| 6 | PUT | `/api/v1/emp/employees/{eid}` | JWT | 200 | Update (partial; JSON or multipart; `remove_picture=true` clears the photo) |
| 7 | DELETE | `/api/v1/emp/employees?eid=xxx` | JWT | 204 | Delete an owned employee and its stored picture |
| 8 | GET | `/api/v1/emp/employees/search?department=&position=` | JWT | 200 | Search by department and/or position |
| – | GET | `/health` | – | 200 | Health and DB status |
| – | GET | `/uploads/<file>` | – | 200 | Stored profile picture |

**Employee fields:** `first_name`, `last_name`, `email`, `position`, `salary` (positive number), `date_of_joining` (YYYY-MM-DD), `department`, `profile_picture` (path or `null`). Responses also include `_id`/`employee_id`, `user` (owner id), `created_at` and `updated_at`.

**Search API**
* Accepts `department`, `position`, or both. At least one is required (400 otherwise).
* Case-insensitive partial match. Input is regex-escaped before use, so `.*` matches only a literal `.*`.
* Always filtered by the logged-in owner. No match returns `200 []`.
* The route is registered **before** `/employees/:eid`, so `search` is never treated as an ID.

**Profile picture upload**
* `multipart/form-data`, field `profile_picture`, on POST and PUT.
* Only JPEG, PNG and WebP. The type is checked twice: by MIME type, and by the file's actual magic bytes. Anything else returns **400**.
* Max **2 MB**. Larger files return **400** "File too large".
* The file is held in memory and written to disk only after validation passes. It gets a random server-generated name (`<timestamp>-<32 hex>.<ext>`); the original filename is never used, so there is no path traversal and no executable upload.
* Replacing or removing a picture deletes the old file. Deleting an employee deletes its picture.
* Pictures are served with `X-Content-Type-Options: nosniff`.

**Status codes used:** 200, 201, 204, 400 (validation, bad id, bad file), 401 (missing, invalid or expired token; bad login), 403 (another user's employee), 404 (not found or unknown route), 409 (duplicate user or employee email), 429 (rate limit), 500 (unexpected; generic message, no stack trace).

---

## 5. Authentication and authorization

1. **Signup**: input is validated, the password is hashed with **bcrypt** (12 rounds), and the user is stored. The password is never returned or logged.
2. **Login**: the user is found by username or email and the password is checked with `bcrypt.compare`. Unknown user and wrong password return the same 401 message, so the API does not reveal which accounts exist. On success the API signs a JWT (`HS256`, `sub` = user id, expires after `JWT_EXPIRES_IN`).
3. **Frontend storage**: the token and basic user info are saved in `localStorage`, so the session survives a refresh, and are mirrored in `AuthContext` React state. The token is never logged to the console.
4. **Sending the token**: an Axios **request interceptor** in `src/api/client.js` adds `Authorization: Bearer <jwt>` to every request.
5. **Expiry and 401**: an Axios **response interceptor** watches for 401s from protected endpoints. On one, it clears the session, redirects to `/login`, and shows "Your session has expired". The frontend also checks the token's `exp` claim on load, and drops a token that has already expired.
6. **Protected routes**: `ProtectedRoute` redirects to `/login` when there is no valid token. `PublicOnlyRoute` sends logged-in users from `/login` and `/signup` to `/employees`.
7. **Ownership (server-side)**: the owner id comes **only from the verified JWT**, never from the request. List and search queries always filter by `{ user: req.user.id }`. Get, update and delete load the record and return **403** if `employee.user` is not the caller (404 if it does not exist). Typing `/employees/<other user's id>` in the browser therefore shows "You do not have permission".

**localStorage trade-off:** localStorage is easy and survives refreshes, but any script running on the page can read it, so an XSS bug could steal the token. This app reduces that risk: React escapes all output, nothing uses `dangerouslySetInnerHTML`, tokens are short-lived (1h), and nginx sends security headers. A stronger design would issue the JWT in a `Secure`, `HttpOnly`, `SameSite` cookie, which page scripts cannot read.

---

## 6. Security summary

| Control | Implementation |
|---|---|
| Password hashing | bcryptjs, 12 salt rounds; `select: false` on the field |
| JWT | HS256, secret from env, 1h expiry; missing, invalid and expired tokens all give 401 |
| Helmet | Security headers. `crossOriginResourcePolicy: cross-origin` so the React origin can display `/uploads` images |
| Rate limiting | `express-rate-limit`. **Login and signup: 10 requests / 15 min per IP**; other `/api` routes: 300 / 15 min. Over the limit returns **429** `{ message: "Too many attempts..." }` plus `RateLimit-*` headers. The UI shows this message on the login and signup forms. |
| Input validation | `express-validator` on every body, param and query: required fields, lengths, email format, positive salary, valid date, valid ObjectId, search length. The frontend mirrors the same rules for usability. |
| CORS | `cors` with an allow-list from `CORS_ORIGIN` (no `*`). Methods GET, POST, PUT, DELETE, OPTIONS; headers `Content-Type` and `Authorization`. |
| Uploads | Type, magic-byte and 2 MB checks; random names; static serving with nosniff; files deleted with their employee |
| Secrets | Only in `.env` files (git-ignored); `.env.example` committed. Compose fails fast if `JWT_SECRET` is missing. |
| Errors | Centralized JSON handler; 5xx responses hide internal details |
| Containers | Backend runs as the non-root `node` user; MongoDB port is not exposed to the host |

---

## 7. Frontend

| Route | Page | Access |
|---|---|---|
| `/login` | Login (username **or** email + password) | Public (logged-in users are redirected) |
| `/signup` | Signup with confirm-password | Public (logged-in users are redirected) |
| `/employees` | Employee table with search (department / position) | Authenticated |
| `/employees/add` | Add employee + picture upload with preview | Authenticated |
| `/employees/:id` | Employee details (photo + all fields), Update and Delete buttons | Authenticated |
| `/employees/:id/edit` | Pre-filled update form, replace or remove picture | Authenticated |
| `*` | Not Found page | Any |

* **Axios**: one shared instance (`src/api/client.js`). Its `baseURL` comes from `VITE_API_BASE_URL`, and it carries the request and response interceptors described above. Each feature has its own API module (`authApi.js`, `employeeApi.js`).
* **State and session**: `AuthContext` (user, login, logout) is backed by `localStorage`. `ToastContext` shows success and error notifications.
* **Forms**: controlled inputs, with client validation matching the backend rules. Backend field errors appear inline, and the submit button is disabled while a request is in flight.
* **Search**: debounced (400 ms). It calls the **backend search API** and does not filter in the browser. The terms are kept in the URL query string, so refresh and Back keep the search. "Clear search" returns to the full list.
* **Pictures**: the type and the 2 MB size are checked before upload. A preview shows before submit. Avatars appear in the table and details, with an initials placeholder when there is no picture.
* **States**: every data screen has loading, empty ("No employees yet" or "No matching employees") and error (with retry) states.
* **Delete** asks for confirmation in an accessible `<dialog>` first.
* **Errors handled in the UI**: 400 (validation), 401 (invalid login, or expired session → redirect to login), 403 / 404 (another user's or missing employee), 409 (user exists), 429 (rate limited), network down, and invalid file type or file too large. Raw errors and stack traces are never shown.
* **Logout** clears the token and user state and replaces the history entry with `/login`. Pressing Back runs the route guard again, which redirects to `/login`.
* **UX**: custom CSS. The layout is responsive: the nav collapses on phones and the table becomes stacked cards. The app has a skip link, labelled inputs, `aria-invalid` and `aria-describedby` on errors, and keyboard-accessible dialogs.

---

## 8. Logging and health check

* Logs are written to `backend/logs/` (mounted to the host in Docker):
  * `access.log`: one line per HTTP request (timestamp, IP, method, URL, status, size, response time).
  * `app.log`: JSON lines for server start, DB connection, signups, logins (success and failure), creates, updates, deletes, searches, validation failures, authorization failures (401 and 403), rate-limit hits, CORS blocks and unexpected errors.
* **Never logged:** passwords, JWTs, the JWT secret or the `Authorization` header. Keys that look sensitive (`password`, `token`, `secret`, `authorization`) are redacted automatically.
* **Health check:** `GET /health` returns `200 {"status":"ok","database":"connected","uptime_seconds":...,"timestamp":...}`, or 503 when the DB is down. Docker Compose uses it as the backend `healthcheck`, and the frontend container waits for it to pass before starting.

---

## 9. Known limitations

* The JWT lives in `localStorage`, which an XSS bug could read (see section 5). There are no refresh tokens: users log in again after an hour.
* Pictures are stored on local disk (a Docker volume). For a multi-instance or cloud deployment, cloud storage such as S3 or Cloudinary would be better.
* Rate-limit counters are kept in memory, so they reset when the backend restarts and are not shared between instances.
* `VITE_API_BASE_URL` is baked in at build time. Changing it requires rebuilding the frontend image.
* There is no pagination on the employee list. That is fine for course-sized data.

---

## 10. AI usage

Generative AI (Claude) was used to help scaffold and review parts of this project, as permitted by the course policy. See the AI Usage Declaration form submitted on D2L.
