# Panduan Testing: Unit Test & Postman

Dokumen ini menjelaskan **konsep dasar unit testing**, **implementasi test di aplikasi Industrix Todo**, dan **cara menguji API secara manual dengan Postman**.

---

## Bagian 1 — Konsep Dasar Unit Testing

### 1.1 Apa itu Testing?

**Testing** adalah proses memverifikasi bahwa kode berperilaku sesuai yang diharapkan — sebelum atau sesudah deploy. Tujuannya:

- Menangkap bug lebih awal
- Dokumentasi perilaku sistem (test sebagai spesifikasi)
- Refactor dengan confidence (ubah kode, jalankan test)

### 1.2 Jenis-jenis Test (Piramida Testing)

```mermaid
pyramid
    title Piramida Testing
    "E2E (sedikit)" : 10
    "Integration (sedang)" : 30
    "Unit (banyak)" : 60
```

| Jenis | Cakupan | Contoh di proyek ini |
|-------|---------|----------------------|
| **Unit test** | Satu fungsi/komponen terisolasi, dependency di-mock | Belum ada test React murni |
| **Integration test** | Beberapa modul bekerja bersama (API + DB) | ✅ `api.test.ts` — HTTP + Sequelize + SQLite |
| **E2E test** | Seluruh aplikasi lewat browser | Belum diimplementasi |

Test di `backend/tests/api.test.ts` secara teknis adalah **integration test** (API + database), meskipun sering disebut "unit test" dalam konteks challenge karena dijalankan per fungsi endpoint.

### 1.3 Anatomi Satu Test (Pola AAA)

Setiap test case biasanya mengikuti **Arrange – Act – Assert**:

| Fase | Arti | Contoh |
|------|------|--------|
| **Arrange** | Siapkan data & kondisi awal | DB kosong, atau sudah ada `categoryId` |
| **Act** | Jalankan aksi yang diuji | `request(app).post('/api/todos').send({...})` |
| **Assert** | Verifikasi hasil | `expect(res.status).toBe(201)` |

**Contoh dari aplikasi:**

```typescript
it('POST /api/todos - should create a new todo', async () => {
  // Act
  const res = await request(app)
    .post('/api/todos')
    .send({ title: 'Test Todo', category_id: categoryId, priority: 'high' });

  // Assert
  expect(res.status).toBe(201);
  expect(res.body.data.title).toBe('Test Todo');
  todoId = res.body.data.id;  // simpan untuk test berikutnya
});
```

### 1.4 Istilah Penting

| Istilah | Arti |
|---------|------|
| **Test suite** | Kumpulan test (`describe('Todos CRUD', ...)`) |
| **Test case** | Satu skenario (`it('should return 404', ...)`) |
| **Assertion** | Pernyataan yang harus benar (`expect(...).toBe(...)`) |
| **Fixture / setup** | Persiapan sebelum test (`beforeAll`, `beforeEach`) |
| **Teardown** | Pembersihan setelah test (`afterAll`) |
| **Mock** | Objek palsu menggantikan dependency nyata |
| **Coverage** | Persentase kode yang dieksekusi oleh test |

### 1.5 Apa yang Diuji vs Apa yang Tidak

**Diuji di aplikasi ini (backend):**

- Status HTTP (200, 201, 400, 404)
- Bentuk response JSON (`data`, `error`, `pagination`)
- CRUD categories & todos
- Validasi input (`title`, `name` wajib)
- Filter (`priority`, `category_id`, `completed`, `search`)
- Pagination metadata
- Toggle completion

**Belum diuji:**

- Komponen React (UI)
- Autentikasi (tidak ada fitur auth)
- Performa / load testing

---

## Bagian 2 — Implementasi Testing di Aplikasi

### 2.1 Stack Testing

| Tool | Peran |
|------|-------|
| **Jest** | Test runner, assertion (`expect`), grouping (`describe`/`it`) |
| **Supertest** | HTTP client yang mengirim request ke Express **tanpa** menjalankan server di port nyata |
| **ts-jest** | Kompilasi TypeScript saat test |
| **SQLite `:memory:`** | Database terisolasi, cepat, reset tiap run |

**Menjalankan test:**

```bash
cd backend
npm test
```

Script di `package.json`: `"test": "jest"`

### 2.2 Konfigurasi Jest

File `backend/jest.config.js`:

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/*.test.ts'],
};
```

- `testEnvironment: 'node'` — untuk backend (bukan browser)
- `testMatch` — hanya file berakhiran `.test.ts`

### 2.3 Setup Database untuk Test

```typescript
beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});
```

| Bagian | Fungsi |
|--------|--------|
| `NODE_ENV = 'test'` | Memuat config SQLite in-memory dari `config.json` |
| `sync({ force: true })` | Drop + buat ulang semua tabel — DB bersih |
| `afterAll` + `close()`` | Tutup koneksi agar Jest bisa exit |

Test **tidak** memakai PostgreSQL Docker — sehingga `npm test` jalan tanpa container.

### 2.4 Supertest: Test HTTP Tanpa Port

```typescript
import request from 'supertest';
import app from '../src/app';  // Express app, bukan server.listen

const res = await request(app).get('/api/todos');
```

Supertest memanggil middleware Express secara langsung — tidak perlu `curl` atau server berjalan di `localhost:3000`.

### 2.5 Struktur File Test

```
backend/tests/
└── api.test.ts    # 21 test cases, 3 describe blocks
```

```mermaid
flowchart TB
    subgraph suite [describe API Routes]
        C[describe Categories CRUD - 5 tests]
        T[describe Todos CRUD - 14 tests]
        D[describe Category deletion - 2 tests]
    end
    C --> T
    T --> D
```

Test saling **bergantung urutan** dalam satu file: `categoryId` dari POST category dipakai POST todo; `todoId` dipakai GET/PUT/PATCH/DELETE. Ini pola **integration test berantai**, bukan test independen murni.

### 2.6 Daftar Test Case (21 total)

#### Categories (5 test)

| # | Test | Ekspektasi |
|---|------|------------|
| 1 | `POST /api/categories` valid | 201, `data.name`, `data.color` |
| 2 | `POST` tanpa `name` | 400, `error` ada |
| 3 | `GET /api/categories` | 200, array tidak kosong |
| 4 | `PUT /api/categories/:id` | 200, nama terupdate |
| 5 | `PUT` id tidak ada | 404 |

#### Todos (14 test)

| # | Test | Ekspektasi |
|---|------|------------|
| 6 | `POST /api/todos` valid | 201, title, priority, category_id |
| 7 | `POST` tanpa `title` | 400 |
| 8 | `GET /api/todos?page=1&limit=10` | 200, `pagination` lengkap |
| 9 | `GET ?priority=high` | Semua item `priority === 'high'` |
| 10 | `GET ?category_id=` | Semua item `category_id` cocok |
| 11 | `GET ?search=Test` | Title mengandung "test" (case insensitive) |
| 12 | `GET /api/todos/:id` | 200, id cocok |
| 13 | `GET` id tidak ada | 404 |
| 14 | `PUT /api/todos/:id` | 200, field terupdate |
| 15 | `PATCH .../complete` (1x) | `completed: true` |
| 16 | `PATCH .../complete` (2x) | `completed: false` |
| 17 | `GET ?completed=true` | Semua `completed === true` |
| 18 | `DELETE /api/todos/:id` | 200, message sukses |
| 19 | `GET` setelah delete | 404 |

#### Category deletion (2 test)

| # | Test | Ekspektasi |
|---|------|------------|
| 20 | `DELETE /api/categories/:id` | 200 |
| 21 | `DELETE` id tidak ada | 404 |

### 2.7 Contoh Assertion yang Dipakai

```typescript
expect(res.status).toBe(201);                    // status HTTP exact
expect(res.body.data.title).toBe('Test Todo');   // nilai field
expect(Array.isArray(res.body.data)).toBe(true); // tipe
expect(res.body.data.length).toBeGreaterThan(0); // numerik
expect(res.body.error).toBeDefined();            // property ada
res.body.data.forEach((todo) => {                // semua item array
  expect(todo.priority).toBe('high');
});
```

### 2.8 Output Test yang Diharapkan

```
PASS  tests/api.test.ts
  API Routes
    Categories CRUD
      ✓ POST /api/categories - should create a new category
      ...
    Todos CRUD
      ✓ POST /api/todos - should create a new todo
      ...
Test Suites: 1 passed, 1 total
Tests:       21 passed, 21 total
```

---

## Bagian 3 — Testing API Manual dengan Postman

### 3.1 Persiapan

1. **Jalankan backend:**

```bash
cd backend
npm install
npm run dev
```

Server harus aktif di **`http://localhost:3000`**.

2. **(Opsional) Seed data:**

```bash
npx sequelize-cli db:seed:all
```

3. **Buka Postman** — buat Collection baru: `Industrix Todo API`

4. **Variable collection** (recommended):

| Variable | Value |
|----------|-------|
| `baseUrl` | `http://localhost:3000/api` |
| `todoId` | *(diisi setelah create todo)* |
| `categoryId` | *(diisi setelah create category)* |

Gunakan `{{baseUrl}}` di URL request.

### 3.2 Headers Umum

Untuk request dengan body JSON:

| Header | Value |
|--------|-------|
| `Content-Type` | `application/json` |

Tidak perlu header auth — API terbuka.

---

### 3.3 Categories

#### GET — List semua kategori

| Field | Value |
|-------|-------|
| Method | `GET` |
| URL | `{{baseUrl}}/categories` |

**Response sukses (200):**

```json
{
  "data": [
    { "id": 1, "name": "Work", "color": "#6366f1", "created_at": "...", "updated_at": "..." }
  ]
}
```

**Yang dicek di Postman:** Status 200, `data` adalah array.

---

#### POST — Buat kategori

| Field | Value |
|-------|-------|
| Method | `POST` |
| URL | `{{baseUrl}}/categories` |
| Body | raw → JSON |

```json
{
  "name": "Work",
  "color": "#6366f1"
}
```

**Response sukses (201):** simpan `data.id` ke variable `categoryId`.

**Test error (400):** kirim body tanpa `name`:

```json
{ "color": "#ff0000" }
```

Ekspektasi: `{ "error": "Name is required" }`

---

#### PUT — Update kategori

| Field | Value |
|-------|-------|
| Method | `PUT` |
| URL | `{{baseUrl}}/categories/{{categoryId}}` |

```json
{
  "name": "Work Updated",
  "color": "#22c55e"
}
```

**Response sukses (200):** `data.name` berubah.

**Test 404:** `PUT {{baseUrl}}/categories/99999`

---

#### DELETE — Hapus kategori

| Field | Value |
|-------|-------|
| Method | `DELETE` |
| URL | `{{baseUrl}}/categories/{{categoryId}}` |

**Response sukses (200):**

```json
{ "message": "Category deleted successfully" }
```

Todo yang terhubung akan punya `category_id: null` (Uncategorized).

---

### 3.4 Todos

#### GET — List todos (pagination + filter)

| Field | Value |
|-------|-------|
| Method | `GET` |
| URL | `{{baseUrl}}/todos` |

**Query params (Params tab di Postman):**

| Key | Contoh | Fungsi |
|-----|--------|--------|
| `page` | `1` | Halaman |
| `limit` | `10` | Item per halaman |
| `search` | `challenge` | Cari di title (LIKE) |
| `category_id` | `1` | Filter kategori |
| `priority` | `high` | Filter prioritas |
| `completed` | `false` | Filter status |

**Contoh URL lengkap:**

```
GET {{baseUrl}}/todos?page=1&limit=10&search=challenge&priority=high&completed=false
```

**Response sukses (200):**

```json
{
  "data": [ /* array todo dengan nested category */ ],
  "pagination": {
    "current_page": 1,
    "per_page": 10,
    "total": 5,
    "total_pages": 1
  }
}
```

---

#### POST — Buat todo

| Field | Value |
|-------|-------|
| Method | `POST` |
| URL | `{{baseUrl}}/todos` |

```json
{
  "title": "Complete coding challenge",
  "description": "Build full-stack todo app",
  "category_id": 1,
  "priority": "high",
  "due_date": "2026-12-31T23:59:59.000Z"
}
```

**Response sukses (201):** simpan `data.id` → `todoId`.

**Test 400:** body tanpa `title`:

```json
{ "description": "No title" }
```

---

#### GET — Detail satu todo

| Field | Value |
|-------|-------|
| Method | `GET` |
| URL | `{{baseUrl}}/todos/{{todoId}}` |

**Response 200:** object `data` dengan nested `category`.

**Test 404:** `GET {{baseUrl}}/todos/99999`

---

#### PUT — Update todo

| Field | Value |
|-------|-------|
| Method | `PUT` |
| URL | `{{baseUrl}}/todos/{{todoId}}` |

```json
{
  "title": "Updated title",
  "description": "New description",
  "category_id": 1,
  "priority": "medium",
  "due_date": null,
  "completed": false
}
```

---

#### PATCH — Toggle selesai

| Field | Value |
|-------|-------|
| Method | `PATCH` |
| URL | `{{baseUrl}}/todos/{{todoId}}/complete` |
| Body | *(kosong)* |

Panggil dua kali: pertama `completed: true`, kedua `false`.

---

#### DELETE — Hapus todo

| Field | Value |
|-------|-------|
| Method | `DELETE` |
| URL | `{{baseUrl}}/todos/{{todoId}}` |

**Response 200:**

```json
{ "message": "Todo deleted successfully" }
```

Verifikasi: `GET {{baseUrl}}/todos/{{todoId}}` → **404**.

---

### 3.5 Urutan Testing Manual yang Disarankan

Alur ini meniru test otomatis dan memastikan semua endpoint berjalan:

```mermaid
flowchart TD
    A[POST category] --> B[GET categories]
    B --> C[POST todo dengan category_id]
    C --> D[GET todos + filter]
    D --> E[GET todo by id]
    E --> F[PUT todo]
    F --> G[PATCH complete x2]
    G --> H[GET completed=true]
    H --> I[DELETE todo]
    I --> J[PUT category]
    J --> K[DELETE category]
```

| Step | Request | Cek |
|------|---------|-----|
| 1 | `POST /categories` | 201, catat `id` |
| 2 | `GET /categories` | Array berisi kategori baru |
| 3 | `POST /todos` | 201, catat `id` |
| 4 | `GET /todos?search=...` | Hasil filter benar |
| 5 | `GET /todos/:id` | Data lengkap + category |
| 6 | `PUT /todos/:id` | Field terupdate |
| 7 | `PATCH /todos/:id/complete` | Toggle completed |
| 8 | `DELETE /todos/:id` | 200, lalu GET → 404 |
| 9 | `DELETE /categories/:id` | 200 |

---

### 3.6 Postman Tests Script (Opsional)

Di tab **Tests** pada request Postman, tambahkan script untuk assert otomatis:

```javascript
// Contoh untuk POST /api/todos
pm.test("Status is 201", function () {
  pm.response.to.have.status(201);
});

pm.test("Response has data.title", function () {
  const json = pm.response.json();
  pm.expect(json.data.title).to.eql("Complete coding challenge");
  pm.environment.set("todoId", json.data.id);
});
```

Ini setara dengan `expect()` di Jest, tetapi dijalankan manual dari Postman.

---

### 3.7 Troubleshooting Postman

| Masalah | Penyebab | Solusi |
|---------|----------|--------|
| `Could not get response` | Backend tidak jalan | `npm run dev` di folder `backend` |
| Connection refused | Port salah | Pastikan URL `localhost:3000` |
| CORS error dari browser | Postman desktop biasanya tidak kena CORS | Pakai Postman app, bukan fetch dari browser |
| 500 pada POST | DB error / FK invalid | Pastikan `category_id` ada di GET categories |
| Body tidak terbaca | Header salah | Set `Content-Type: application/json` |
| HTML bukan JSON | URL salah | Pastikan prefix `/api` |

---

### 3.8 Perbandingan: Jest vs Postman

| Aspek | Jest + Supertest | Postman |
|-------|------------------|---------|
| Tujuan | Otomatis, CI, regression | Eksplorasi manual, demo, debug |
| Database | SQLite in-memory | DB dev (SQLite/Postgres) |
| Kecepatan | Detik, repeatable | Manual per request |
| Assertion | `expect()` di kode | Tests tab / mata manusia |
| Kapan dipakai | Setiap commit / `npm test` | Saat develop endpoint baru |

Keduanya saling melengkapi: **Jest** menjaga kualitas jangka panjang; **Postman** membantu eksplorasi dan dokumentasi interaktif.

---

## Ringkasan

| Topik | Inti |
|-------|------|
| **Unit testing** | Verifikasi unit kode terkecil; pola AAA (Arrange-Act-Assert) |
| **Di aplikasi ini** | Integration test API: Jest + Supertest + SQLite, 21 cases |
| **Menjalankan** | `cd backend && npm test` |
| **Postman** | `http://localhost:3000/api` — CRUD categories & todos, query filter/pagination |
| **Urutan manual** | Category → Todo → filter → update → toggle → delete |
