# Alur Lengkap Aplikasi Todo

Dokumen ini menjelaskan alur data dari interaksi pengguna di frontend, request HTTP ke backend, query database, hingga response kembali ke UI.

## Gambaran Arsitektur

```mermaid
sequenceDiagram
    participant UI as React UI (App.tsx)
    participant Ctx as TodoContext
    participant API as Express API (:3000)
    participant Ctrl as Controller
    participant ORM as Sequelize
    participant DB as PostgreSQL

    UI->>Ctx: Klik tombol / submit form
    Ctx->>API: fetch() HTTP request
    API->>Ctrl: Route → handler
    Ctrl->>ORM: Todo.create / findAndCountAll / dll
    ORM->>DB: SQL query
    DB-->>ORM: Rows
    ORM-->>Ctrl: Model instances
    Ctrl-->>API: res.json()
    API-->>Ctx: JSON response
    Ctx->>Ctx: setState (todos, pagination, dll)
    Ctx-->>UI: Re-render UI
```

### Stack Teknologi

| Lapisan | Teknologi | Port / Lokasi |
|---------|-----------|---------------|
| Frontend | React + Vite + TypeScript + Ant Design | `http://localhost:5173` |
| State management | React Context API (`TodoContext`) | `frontend/src/context/TodoContext.tsx` |
| Backend | Node.js + Express + TypeScript | `http://localhost:3000` |
| ORM | Sequelize | `backend/src/models/` |
| Database | PostgreSQL (Docker) | Port `5432`, DB `industrix_todo` |

---

## 1. Inisialisasi Aplikasi (Tanpa Klik Tombol)

Saat halaman pertama kali dibuka:

1. **`frontend/src/main.tsx`** — Me-render `App` dengan `ConfigProvider` (tema Ant Design dark).
2. **`frontend/src/App.tsx`** — Membungkus seluruh UI dengan `<TodoProvider>`.
3. **`frontend/src/context/TodoContext.tsx`** — Dua `useEffect` otomatis dijalankan:
   - `fetchCategories()` → `GET http://localhost:3000/api/categories`
   - `fetchTodos()` → `GET http://localhost:3000/api/todos?page=1&limit=10`
4. Hasil response disimpan ke state React: `todos`, `categories`, `pagination`.
5. **`TodoApp`** di `App.tsx` me-render grid kartu todo dari state tersebut.

### Startup Backend

File `backend/src/server.ts`:

1. `sequelize.authenticate()` — Memverifikasi koneksi ke PostgreSQL.
2. `sequelize.sync()` (mode development) — Membuat tabel jika belum ada.
3. `app.listen(3000)` — Server Express siap menerima request.

---

## 2. Contoh Alur Lengkap: Membuat Todo Baru

Contoh paling representatif: user klik **New Task** → isi form → klik **Create Task**.

### Langkah A — Interaksi di Frontend

| # | File | Peristiwa |
|---|------|-----------|
| 1 | `frontend/src/App.tsx` | Klik **New Task** → `setCreateDrawerOpen(true)` → Drawer form terbuka |
| 2 | `frontend/src/App.tsx` | User mengisi form, klik **Create Task** (`htmlType="submit"`) |
| 3 | `frontend/src/App.tsx` | Ant Design Form memanggil handler `onCreateFinish` |

Handler `onCreateFinish` memformat `due_date` ke ISO string, lalu memanggil `createTodo()` dari context:

```typescript
const onCreateFinish = async (values: any) => {
  await createTodo({
    ...values,
    due_date: values.due_date ? values.due_date.toISOString() : null
  });
  message.success('Todo created!');
  setCreateDrawerOpen(false);
  createForm.resetFields();
};
```

### Langkah B — TodoContext Mengirim HTTP Request

Fungsi `createTodo` di `frontend/src/context/TodoContext.tsx`:

```typescript
const createTodo = async (todo: Partial<Todo>) => {
  const res = await fetch('http://localhost:3000/api/todos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(todo),
  });
  if (res.ok) fetchTodos(); // refresh daftar todo
};
```

**Detail request:**

| Properti | Nilai |
|----------|-------|
| Method | `POST` |
| URL | `http://localhost:3000/api/todos` |
| Headers | `Content-Type: application/json` |
| Body | `{ title, description, category_id, priority, due_date }` |

### Langkah C — Express Menerima Request

File `backend/src/app.ts`:

```
Request masuk
  → express.json()     // parse body JSON
  → cors()             // izinkan origin frontend (port 5173)
  → app.use('/api', routes)
```

File `backend/src/routes/index.ts`:

```
POST /api/todos  →  createTodo (todoController)
```

### Langkah D — Controller: Validasi & Bisnis Logic

File `backend/src/controllers/todoController.ts`, fungsi `createTodo`:

1. Ekstrak `title`, `description`, `category_id`, `priority`, `due_date` dari `req.body`.
2. Validasi: jika `title` kosong → response `400 { error: "Title is required" }`.
3. `Todo.create(...)` — INSERT ke database via Sequelize.
4. `Todo.findByPk(id, { include: Category })` — Ambil todo beserta data kategori (JOIN).
5. Response `201` dengan body `{ data: todoWithCategory }`.

### Langkah E — Query ke Database (via Sequelize)

Sequelize menerjemahkan `Todo.create(...)` menjadi SQL kira-kira:

```sql
INSERT INTO todos (title, description, category_id, priority, due_date, completed, created_at, updated_at)
VALUES ($1, $2, $3, $4, $5, false, NOW(), NOW())
RETURNING *;
```

Query `findByPk` dengan `include: Category` menghasilkan LEFT JOIN:

```sql
SELECT todos.*, categories.*
FROM todos
LEFT JOIN categories ON todos.category_id = categories.id
WHERE todos.id = $1;
```

### Skema Database

Definisi tabel di `backend/migrations/001_create_schema.up.sql`:

**Tabel `categories`**

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| `id` | SERIAL PK | Auto-increment |
| `name` | VARCHAR(255) NOT NULL | Nama kategori |
| `color` | VARCHAR(50) | Warna hex, default `#000000` |
| `created_at`, `updated_at` | TIMESTAMP | Timestamp otomatis |

**Tabel `todos`**

| Kolom | Tipe | Keterangan |
|-------|------|------------|
| `id` | SERIAL PK | Auto-increment |
| `title` | VARCHAR(255) NOT NULL | Judul task |
| `description` | TEXT | Opsional |
| `completed` | BOOLEAN | Default `false` |
| `category_id` | INTEGER FK | Referensi `categories.id`, `ON DELETE SET NULL` |
| `priority` | VARCHAR(50) | `low` / `medium` / `high` |
| `due_date` | TIMESTAMP | Opsional |
| `created_at`, `updated_at` | TIMESTAMP | Timestamp otomatis |

**Relasi:** Satu kategori → banyak todo (`Category.hasMany(Todo)`). Menghapus kategori tidak menghapus todo; `category_id` di-set `NULL`.

Koneksi database dikonfigurasi di `backend/src/config/database.ts` menggunakan `backend/config/config.json`.

### Langkah F — Response HTTP ke Frontend

**Response sukses (HTTP 201):**

```json
{
  "data": {
    "id": 42,
    "title": "Judul task",
    "description": "Deskripsi opsional",
    "completed": false,
    "category_id": 1,
    "priority": "low",
    "due_date": "2026-05-19T00:00:00.000Z",
    "category": {
      "id": 1,
      "name": "Work",
      "color": "#6366f1"
    },
    "created_at": "2026-05-19T10:00:00.000Z",
    "updated_at": "2026-05-19T10:00:00.000Z"
  }
}
```

**Response error validasi (HTTP 400):**

```json
{ "error": "Title is required" }
```

### Langkah G — Refresh UI

Jika `res.ok`, `createTodo` memanggil `fetchTodos()`:

1. `setLoading(true)`
2. `GET /api/todos?page=1&...&limit=10` (dengan filter aktif)
3. Backend menjalankan `Todo.findAndCountAll` → mengembalikan `data` + `pagination`
4. `setTodos(data.data)` dan `setPagination(data.pagination)`
5. `setLoading(false)`
6. React re-render → grid Bento menampilkan todo baru

---

## 3. Semua Alur Interaksi Pengguna

| Aksi User | Handler Frontend | HTTP Request | Controller | Operasi DB |
|-----------|------------------|--------------|------------|------------|
| Buka halaman | `useEffect` → `fetchTodos`, `fetchCategories` | `GET /todos`, `GET /categories` | `getTodos`, `getCategories` | `SELECT` + `COUNT`, `SELECT categories` |
| Search / filter / pagination | `setFilters` → trigger `fetchTodos` | `GET /todos?...` | `getTodos` | `SELECT` + `WHERE` + `LIMIT`/`OFFSET` |
| New Task → Create | `createTodo` | `POST /todos` | `createTodo` | `INSERT` |
| Checkbox "Mark complete" | `toggleComplete` | `PATCH /todos/:id/complete` | `toggleTodoComplete` | `UPDATE completed` |
| Edit → Save Changes | `updateTodo` | `PUT /todos/:id` | `updateTodo` | `UPDATE` |
| Delete (Popconfirm) | `deleteTodo` | `DELETE /todos/:id` | `deleteTodo` | `DELETE` |
| Categories → Add | `createCategory` | `POST /categories` | `createCategory` | `INSERT categories` |
| Categories → Update | `updateCategory` | `PUT /categories/:id` | `updateCategory` | `UPDATE categories` |
| Categories → Delete | `deleteCategory` | `DELETE /categories/:id` | `deleteCategory` | `DELETE categories` |

### Alur Filter & Pagination

**Frontend** (`TodoContext.tsx`):

- State `filters`: `{ page, search, category_id, priority, completed }`
- Setiap perubahan filter (search, select category, dll.) memanggil `setFilters`
- `fetchTodos` membangun query string dari `filters` yang tidak kosong + `limit=10`

**Backend** (`todoController.ts`, `getTodos`):

- Membaca query params: `page`, `limit`, `search`, `category_id`, `priority`, `completed`
- Membangun objek `where` dinamis:
  - `search` → `title LIKE '%value%'`
  - `category_id`, `priority` → exact match
  - `completed` → boolean (`true` / `false`)
- `Todo.findAndCountAll({ where, limit, offset, include: Category })`
- Response: `{ data: rows, pagination: { current_page, per_page, total, total_pages } }`

---

## 4. Struktur File Penting

```
codingchallenge/
├── frontend/
│   ├── src/
│   │   ├── main.tsx              # Entry point React
│   │   ├── App.tsx               # UI utama, form, grid, drawer
│   │   ├── context/
│   │   │   └── TodoContext.tsx   # State + semua panggilan API
│   │   ├── components/           # PremiumCard, PremiumButton, dll.
│   │   └── types/index.ts        # TypeScript interfaces
│   └── vite.config.ts
├── backend/
│   ├── src/
│   │   ├── server.ts             # Startup + DB sync
│   │   ├── app.ts                # Express middleware + routing
│   │   ├── routes/index.ts       # Pemetaan endpoint → controller
│   │   ├── controllers/
│   │   │   ├── todoController.ts
│   │   │   └── categoryController.ts
│   │   ├── models/
│   │   │   ├── Todo.ts
│   │   │   └── Category.ts
│   │   └── config/database.ts    # Koneksi Sequelize
│   └── migrations/
│       └── 001_create_schema.up.sql
└── docker-compose.yml            # PostgreSQL container
```

---

## 5. Ringkasan Alur per Lapisan

```
[Tombol / Form UI]     App.tsx (event handler)
        ↓
[State & API calls]    TodoContext.tsx (fetch → setState)
        ↓
[HTTP Request]         POST/GET/PUT/PATCH/DELETE → localhost:3000/api/...
        ↓
[Express Middleware]   app.ts (json parser, CORS)
        ↓
[Routing]              routes/index.ts
        ↓
[Controller]           todoController / categoryController (validasi + logic)
        ↓
[ORM]                  Sequelize Model (Todo, Category)
        ↓
[Database]             PostgreSQL (tabel todos, categories)
        ↓
[Response JSON]        ← naik kembali ke frontend
        ↓
[Re-render UI]         React update state → tampilan baru
```

---

## 6. Endpoint API

Base URL: `http://localhost:3000/api`

### Todos

| Method | Endpoint | Fungsi |
|--------|----------|--------|
| `GET` | `/todos` | Daftar todo (pagination + filter) |
| `POST` | `/todos` | Buat todo baru |
| `GET` | `/todos/:id` | Detail satu todo |
| `PUT` | `/todos/:id` | Update todo |
| `DELETE` | `/todos/:id` | Hapus todo |
| `PATCH` | `/todos/:id/complete` | Toggle status selesai |

Query params `GET /todos`: `page`, `limit`, `search`, `category_id`, `priority`, `completed`

### Categories

| Method | Endpoint | Fungsi |
|--------|----------|--------|
| `GET` | `/categories` | Daftar semua kategori |
| `POST` | `/categories` | Buat kategori baru |
| `PUT` | `/categories/:id` | Update kategori |
| `DELETE` | `/categories/:id` | Hapus kategori |
