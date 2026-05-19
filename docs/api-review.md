# Review API REST, HTTP Status Code & Error Handling

Dokumen ini meninjau struktur API backend Industrix Todo: kesesuaian dengan konvensi REST, penggunaan HTTP status code, dan pola penanganan error.

**Base URL:** `http://localhost:3000/api`

---

## 1. Review Struktur API — Apakah Sudah RESTful?

### 1.1 Prinsip REST yang Dipenuhi

| Prinsip REST | Implementasi di aplikasi ini | Status |
|--------------|------------------------------|--------|
| Resource berbasis URL | `/todos`, `/categories` (nama jamak, noun) | ✅ |
| HTTP verb sesuai aksi | GET baca, POST buat, PUT ubah, DELETE hapus | ✅ |
| Identitas resource di path | `/todos/:id`, `/categories/:id` | ✅ |
| Stateless | Tidak ada session; setiap request mandiri | ✅ |
| Response JSON | `{ data: ... }`, `{ error: ... }`, `{ pagination: ... }` | ✅ |
| Filter via query string | `GET /todos?page=1&search=...&priority=high` | ✅ |

### 1.2 Daftar Endpoint Lengkap

#### Categories

| Method | Endpoint | Controller | Deskripsi |
|--------|----------|------------|-----------|
| `GET` | `/api/categories` | `getCategories` | Daftar semua kategori |
| `POST` | `/api/categories` | `createCategory` | Buat kategori baru |
| `PUT` | `/api/categories/:id` | `updateCategory` | Update kategori |
| `DELETE` | `/api/categories/:id` | `deleteCategory` | Hapus kategori |

#### Todos

| Method | Endpoint | Controller | Deskripsi |
|--------|----------|------------|-----------|
| `GET` | `/api/todos` | `getTodos` | Daftar todo (pagination + filter) |
| `POST` | `/api/todos` | `createTodo` | Buat todo baru |
| `GET` | `/api/todos/:id` | `getTodoById` | Detail satu todo |
| `PUT` | `/api/todos/:id` | `updateTodo` | Update todo |
| `DELETE` | `/api/todos/:id` | `deleteTodo` | Hapus todo |
| `PATCH` | `/api/todos/:id/complete` | `toggleTodoComplete` | Toggle status `completed` |

Definisi routing ada di `backend/src/routes/index.ts`.

### 1.3 Kesimpulan Review REST

**Secara keseluruhan: API ini mengikuti konvensi REST dengan baik** untuk operasi CRUD standar pada dua resource (`todos` dan `categories`).

**Yang sudah benar:**
- Empat verb utama (`GET`, `POST`, `PUT`, `DELETE`) dipetakan ke operasi yang tepat
- URL memakai **plural noun** (`/todos`, bukan `/todo`)
- Operasi koleksi vs item tunggal dipisah jelas (`/todos` vs `/todos/:id`)
- `POST` untuk create, `PUT` untuk update by id, `DELETE` untuk remove by id
- Filtering dan pagination hanya di `GET` koleksi (query params), bukan di body

**Catatan / area perbaikan (bukan salah, tapi bisa lebih idiomatis):**

| Topik | Kondisi saat ini | Alternatif REST yang umum |
|-------|------------------|---------------------------|
| Toggle complete | `PATCH /todos/:id/complete` (action URL) | `PATCH /todos/:id` dengan body `{ "completed": true }` |
| Response DELETE | `200` + `{ message: "..." }` | `204 No Content` tanpa body |
| Update partial | `PUT` menerima field sebagian | Beberapa API memakai `PATCH` untuk partial update |
| Route tidak dikenal | Tidak ada handler 404 global | Middleware `app.use((req,res) => res.status(404)...)` |
| Autentikasi | Tidak ada | `401 Unauthorized` jika nanti ada auth |

Endpoint `PATCH /todos/:id/complete` adalah **sub-resource action** — masih valid dan praktis, terutama untuk toggle (flip boolean tanpa kirim body). Ini sedikit kurang “murni” REST dibanding update field `completed` langsung, tetapi umum dipakai di API produksi.

---

## 2. Pemetaan HTTP Method → Operasi

```mermaid
flowchart LR
    subgraph todos [Resource: /todos]
        G1[GET /todos] --> List
        G2[GET /todos/:id] --> ReadOne
        P1[POST /todos] --> Create
        P2[PUT /todos/:id] --> Update
        D1[DELETE /todos/:id] --> Delete
        PA[PATCH /todos/:id/complete] --> Toggle
    end
```

| Verb | Idempotent? | Safe? | Dipakai untuk |
|------|-------------|-------|---------------|
| `GET` | Ya | Ya (hanya baca) | List & detail |
| `POST` | Tidak | Tidak | Create resource baru |
| `PUT` | Ya | Tidak | Replace/update resource by id |
| `PATCH` | Tidak* | Tidak | Partial update / aksi khusus (toggle) |
| `DELETE` | Ya | Tidak | Hapus resource by id |

\*Toggle `completed` secara praktis idempotent jika dipanggil genap kali, tetapi semantiknya adalah operasi ubah state.

---

## 3. Penggunaan HTTP Status Code

### 3.1 Status Code yang **Digunakan** di Aplikasi Ini

| Code | Nama | Kapan dipakai | Contoh endpoint |
|------|------|---------------|-----------------|
| **200** | OK | Request sukses (baca, update, delete, toggle) | `GET /todos`, `PUT /todos/1`, `DELETE /todos/1` |
| **201** | Created | Resource baru berhasil dibuat | `POST /todos`, `POST /categories` |
| **400** | Bad Request | Validasi gagal (input tidak valid) | `POST /todos` tanpa `title` |
| **404** | Not Found | Resource dengan `id` tidak ada | `GET /todos/99999` |
| **500** | Internal Server Error | Exception / error database tidak tertangani | Error Sequelize, crash di `try` block |

**Default Express:** `res.json(...)` tanpa `.status()` otomatis mengirim **200**.

### 3.2 Status Code yang **Tidak Digunakan** (dan alasannya)

| Code | Nama | Kenapa tidak ada |
|------|------|------------------|
| **401** | Unauthorized | Tidak ada autentikasi (login, JWT, API key) |
| **403** | Forbidden | Tidak ada otorisasi per role |
| **422** | Unprocessable Entity | Validasi manual pakai `400`, bukan `422` |
| **204** | No Content | DELETE mengembalikan `200` + JSON message |

### 3.3 Penjelasan Detail per Status Code

#### 200 OK

Response sukses untuk operasi yang **bukan** pembuatan resource baru.

```json
// GET /api/todos
{
  "data": [ /* array todo */ ],
  "pagination": { "current_page": 1, "per_page": 10, "total": 5, "total_pages": 1 }
}

// PUT /api/todos/1
{ "data": { "id": 1, "title": "Updated", /* ... */ } }

// DELETE /api/todos/1
{ "message": "Todo deleted successfully" }
```

#### 201 Created

Dipakai setelah `POST` berhasil — memberi sinyal ke client bahwa **resource baru** telah dibuat.

```typescript
// todoController.ts
res.status(201).json({ data: todoWithCategory });
```

Client bisa memakai `data.id` dari response tanpa `GET` ulang (meski aplikasi frontend saat ini memanggil `fetchTodos()` lagi).

#### 400 Bad Request

Dipakai untuk **kesalahan input dari client** sebelum menyentuh database (validasi manual).

```typescript
if (!title) return res.status(400).json({ error: 'Title is required' });
if (!name) return res.status(400).json({ error: 'Name is required' });
```

Artinya: request dipahami server, tetapi **tidak memenuhi aturan bisnis** (field wajib kosong).

#### 401 Unauthorized

**Tidak diimplementasi** di aplikasi ini.

Secara standar, `401` berarti: client harus **mengautentikasi** (misalnya kirim token/login) sebelum mengakses resource. Cocok jika nanti ditambah middleware:

```typescript
// Contoh masa depan (belum ada di codebase)
if (!req.headers.authorization) {
  return res.status(401).json({ error: 'Authentication required' });
}
```

Jangan campurkan dengan `403 Forbidden`: `403` = sudah login tapi **tidak punya izin** ke resource tersebut.

#### 404 Not Found

Resource dengan `id` di URL **tidak ditemukan** di database.

```typescript
const todo = await Todo.findByPk(id);
if (!todo) return res.status(404).json({ error: 'Todo not found' });
```

Ini berbeda dari `400`: `404` = ID valid secara format, tetapi **tidak ada datanya**.

#### 500 Internal Server Error

Dipakai di blok `catch` ketika terjadi exception (database down, constraint violation Sequelize, error tak terduga).

```typescript
} catch (error) {
  res.status(500).json({ error: 'Failed to fetch todos' });
}
```

Pesan ke client **generik** (tidak mengekspos stack trace) — praktik keamanan yang benar untuk production.

### 3.4 Matriks Response per Endpoint

| Endpoint | Sukses | Validasi gagal | Tidak ditemukan | Server error |
|----------|--------|----------------|-----------------|--------------|
| `GET /todos` | 200 | — | — | 500 |
| `GET /todos/:id` | 200 | — | 404 | 500 |
| `POST /todos` | 201 | 400 (no title) | — | 500 |
| `PUT /todos/:id` | 200 | — | 404 | 500 |
| `DELETE /todos/:id` | 200 | — | 404 | 500 |
| `PATCH /todos/:id/complete` | 200 | — | 404 | 500 |
| `GET /categories` | 200 | — | — | 500 |
| `POST /categories` | 201 | 400 (no name) | — | 500 |
| `PUT /categories/:id` | 200 | — | 404 | 500 |
| `DELETE /categories/:id` | 200 | — | 404 | 500 |

---

## 4. Format Response API

### Sukses

```json
{
  "data": { /* object atau array */ }
}
```

List todo dengan pagination:

```json
{
  "data": [ /* todos */ ],
  "pagination": {
    "current_page": 1,
    "per_page": 10,
    "total": 25,
    "total_pages": 3
  }
}
```

### Error

```json
{
  "error": "Pesan error yang dapat dibaca manusia"
}
```

Struktur konsisten di semua controller — memudahkan frontend mengecek `res.ok` atau `data.error`.

---

## 5. Penanganan Error di Backend

### 5.1 Arsitektur Saat Ini

Tidak ada **global error middleware** di `app.ts`. Setiap handler controller menangani error sendiri:

```
Request
  → express.json() / cors()
  → routes/index.ts
  → controller (try/catch per fungsi)
  → res.status(...).json({ error: "..." })
```

File `backend/src/app.ts` hanya memasang middleware dasar:

```typescript
app.use(express.json());
app.use(cors());
app.use('/api', routes);
```

### 5.2 Pola try/catch di Controller

Setiap fungsi export di `todoController.ts` dan `categoryController.ts` mengikuti pola yang sama:

```typescript
export const createTodo = async (req: Request, res: Response) => {
  try {
    // 1. Ekstrak input
    const { title, description, category_id, priority, due_date } = req.body;

    // 2. Validasi manual (→ 400)
    if (!title) return res.status(400).json({ error: 'Title is required' });

    // 3. Operasi database
    const todo = await Todo.create({ ... });

    // 4. Response sukses (→ 201)
    res.status(201).json({ data: todoWithCategory });

  } catch (error) {
    // 5. Fallback error (→ 500)
    res.status(500).json({ error: 'Failed to create todo' });
  }
};
```

**Alur keputusan error:**

```mermaid
flowchart TD
    A[Request masuk] --> B{Validasi input}
    B -->|Gagal| C[400 Bad Request]
    B -->|OK| D[Query database]
    D --> E{Resource ada?}
    E -->|Tidak untuk GET/PUT/DELETE by id| F[404 Not Found]
    E -->|Ada / operasi koleksi| G[Operasi sukses]
    G --> H{POST baru?}
    H -->|Ya| I[201 Created]
    H -->|Tidak| J[200 OK]
    D -->|Exception| K[500 Internal Server Error]
```

### 5.3 Jenis Error yang Ditangani

| Jenis | Lapisan | Contoh | Status |
|-------|---------|--------|--------|
| **Validasi input** | Controller (manual) | `title` kosong saat POST | 400 |
| **Resource tidak ada** | Controller (setelah `findByPk`) | `id=99999` | 404 |
| **Error database / runtime** | `catch` block | Koneksi DB putus, constraint FK | 500 |
| **Startup DB** | `server.ts` | `sequelize.authenticate()` gagal | Log ke console, server tidak start |

### 5.4 Apa yang **Tidak** Ditangani Secara Eksplisit

| Skenario | Perilaku saat ini |
|----------|-------------------|
| `category_id` invalid (FK tidak ada) | Kemungkinan masuk `catch` → **500** (bukan 400/404) |
| `id` bukan angka | Sequelize/query mungkin gagal → **500** |
| Route `/api/unknown` | Express default HTML 404 (bukan JSON) |
| Duplicate category name | Tidak ada unique constraint → tidak error |
| Logging error server-side | `error` di `catch` **tidak di-log** (`console.error` tidak dipanggil) |
| Error object detail ke client | Hanya pesan generik; stack trace disembunyikan |

### 5.5 Verifikasi lewat Unit Test

Test di `backend/tests/api.test.ts` memverifikasi status code utama:

- `POST` tanpa field wajib → **400**
- `GET`/`PUT`/`DELETE` dengan id tidak ada → **404**
- CRUD sukses → **200** / **201**

Contoh:

```typescript
it('POST /api/todos - should return 400 if title is missing', async () => {
  const res = await request(app).post('/api/todos').send({ description: 'No title' });
  expect(res.status).toBe(400);
  expect(res.body.error).toBeDefined();
});
```

### 5.6 Rekomendasi Perbaikan (Opsional)

Jika API berkembang, pertimbangkan:

1. **Middleware error global** — satu tempat untuk format `{ error }` dan logging
2. **Validasi schema (Zod/Joi)** — ganti `if (!title)` manual, bedakan 400 vs 422
3. **404 handler** untuk route tidak terdaftar
4. **`console.error(error)`** di `catch` untuk debugging
5. **401/403** saat autentikasi ditambahkan
6. **204** untuk DELETE sukses (tanpa body)
7. Tangani Sequelize `ForeignKeyConstraintError` → **400** dengan pesan jelas

---

## 6. Ringkasan

| Aspek | Kesimpulan |
|-------|------------|
| **REST convention** | ✅ GET, POST, PUT, DELETE dipakai benar; resource plural; PATCH untuk toggle |
| **200** | Sukses baca, update, delete, toggle |
| **201** | Sukses create (POST) |
| **400** | Validasi input gagal |
| **401** | ❌ Tidak dipakai (tidak ada auth) |
| **404** | Resource by id tidak ditemukan |
| **500** | Exception di controller |
| **Error handling** | Per-controller `try/catch`, validasi manual, pesan error generik ke client |
