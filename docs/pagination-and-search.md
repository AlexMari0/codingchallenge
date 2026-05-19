# Pagination & Search / Filter di Backend

Dokumen ini menjelaskan implementasi **pagination (offset/limit)** dan **search + filter by field** pada endpoint `GET /api/todos`, beserta cara frontend mengonsumsinya.

**Lokasi utama:** `backend/src/controllers/todoController.ts` → fungsi `getTodos`

---

## 1. Gambaran Alur

```mermaid
flowchart LR
    A[Query params dari URL] --> B[Parse page, limit, filter]
    B --> C[Hitung offset]
    B --> D[Bangun objek where]
    C --> E[Todo.findAndCountAll]
    D --> E
    E --> F[rows + count]
    F --> G[Response JSON data + pagination]
```

**Contoh request:**

```
GET /api/todos?page=2&limit=10&search=challenge&category_id=1&priority=high&completed=false
```

---

## 2. Pagination: Offset & Limit

### 2.1 Query Parameters

| Parameter | Default | Tipe | Fungsi |
|-----------|---------|------|--------|
| `page` | `1` | integer | Halaman ke berapa (1-based) |
| `limit` | `10` | integer | Jumlah baris per halaman |

**Kode parsing:**

```typescript
const page = parseInt(req.query.page as string) || 1;
const limit = parseInt(req.query.limit as string) || 10;
const offset = (page - 1) * limit;
```

### 2.2 Rumus Offset

Pagination memakai pola **offset-based** (bukan cursor-based):

```
offset = (page - 1) × limit
```

| page | limit | offset | Arti |
|------|-------|--------|------|
| 1 | 10 | 0 | Baris 1–10 |
| 2 | 10 | 10 | Baris 11–20 |
| 3 | 10 | 20 | Baris 21–30 |

### 2.3 Eksekusi di Sequelize

```typescript
const { count, rows } = await Todo.findAndCountAll({
  where,
  limit,
  offset,
  order: [['created_at', 'DESC']],
  include: [{ model: Category, as: 'category' }]
});
```

`findAndCountAll` menjalankan **dua operasi**:

1. **`SELECT ... LIMIT n OFFSET m`** — mengambil baris untuk halaman saat ini (`rows`)
2. **`SELECT COUNT(*)`** — menghitung total baris yang memenuhi `where` (`count`), **tanpa** limit/offset

**SQL setara (halaman 2, 10 per halaman, tanpa filter):**

```sql
-- Data halaman
SELECT todos.*, categories.*
FROM todos
LEFT JOIN categories ON todos.category_id = categories.id
ORDER BY todos.created_at DESC
LIMIT 10 OFFSET 10;

-- Total untuk metadata pagination
SELECT COUNT(*) AS count
FROM todos
WHERE /* klausa filter jika ada */;
```

> **Catatan:** Dengan `include` (JOIN), Sequelize menghitung `count` pada tabel utama (`todos`) sesuai filter `where`, bukan jumlah baris hasil join yang terduplikasi.

### 2.4 Response Metadata Pagination

```typescript
res.json({
  data: rows,
  pagination: {
    current_page: page,
    per_page: limit,
    total: count,
    total_pages: Math.ceil(count / limit)
  }
});
```

**Contoh response:**

```json
{
  "data": [ /* maksimal 10 todo */ ],
  "pagination": {
    "current_page": 2,
    "per_page": 10,
    "total": 25,
    "total_pages": 3
  }
}
```

| Field | Arti |
|-------|------|
| `current_page` | Halaman yang diminta client |
| `per_page` | `limit` yang dipakai |
| `total` | Total todo yang lolos filter (semua halaman) |
| `total_pages` | `ceil(total / per_page)` — untuk UI pagination |

**Contoh perhitungan:** `total = 25`, `per_page = 10` → `total_pages = 3`

### 2.5 Urutan Data

```typescript
order: [['created_at', 'DESC']]
```

Todo terbaru tampil di atas — konsisten di setiap halaman.

### 2.6 Integrasi Frontend (ringkas)

`TodoContext.tsx` mengirim `page` dari state `filters` dan selalu menambahkan `limit=10`:

```typescript
Object.entries(filters).forEach(([key, value]) => {
  if (value !== '') queryParams.append(key, String(value));
});
queryParams.append('limit', '10');
```

Saat user ganti halaman di Ant Design `Pagination`, `setFilters({ page })` memicu `fetchTodos` ulang.

---

## 3. Search: LIKE Query pada Title

### 3.1 Query Parameter

| Parameter | Contoh | Kolom DB |
|-----------|--------|----------|
| `search` | `challenge` | `todos.title` |

### 3.2 Implementasi

```typescript
const search = req.query.search as string;

if (search) {
  where.title = { [Op.like]: `%${search}%` };
}
```

Sequelize `Op.like` diterjemahkan ke SQL:

```sql
WHERE todos.title LIKE '%challenge%'
```

### 3.3 Karakteristik LIKE `%...%`

| Aspek | Perilaku di aplikasi ini |
|-------|--------------------------|
| Pencarian | **Substring** — cocok di mana pun di `title` |
| Case sensitivity | Tergantung database/collation (SQLite default often case-insensitive untuk ASCII) |
| Kolom lain | `description` **tidak** ikut dicari |
| Kosong / tidak dikirim | Klausa search **tidak** ditambahkan → semua title |

**Contoh:**

| search | Todo title | Cocok? |
|--------|------------|--------|
| `Test` | "Test Todo" | ✅ |
| `test` | "Complete Test Task" | ✅ (biasanya, tergantung DB) |
| `odo` | "Test Todo" | ✅ (substring) |
| `xyz` | "Test Todo" | ❌ |

### 3.4 Test yang Memverifikasi Search

```typescript
// backend/tests/api.test.ts
const res = await request(app).get('/api/todos?search=Test');
res.body.data.forEach((todo) => {
  expect(todo.title.toLowerCase()).toContain('test');
});
```

---

## 4. Filter by Field (Exact Match)

Selain search, backend mendukung filter **exact equality** pada field tertentu.

### 4.1 Daftar Filter

| Query param | Klausa `where` | SQL setara | Nilai contoh |
|-------------|----------------|------------|--------------|
| `category_id` | `category_id: category_id` | `category_id = '1'` | `1`, `2`, ... |
| `priority` | `priority: priority` | `priority = 'high'` | `high`, `medium`, `low` |
| `completed` | `completed: completed === 'true'` | `completed = true/false` | `true`, `false` |

**Kode lengkap:**

```typescript
const where: any = {};

if (search) {
  where.title = { [Op.like]: `%${search}%` };
}
if (category_id) {
  where.category_id = category_id;
}
if (priority) {
  where.priority = priority;
}
if (completed !== undefined && completed !== '') {
  where.completed = completed === 'true';
}
```

### 4.2 Perbedaan Search vs Filter

| | Search (`search`) | Filter (`category_id`, dll.) |
|---|-------------------|------------------------------|
| Operator SQL | `LIKE '%x%'` | `=` (equality) |
| Tipe cocok | Partial / substring | Exact |
| Field | Hanya `title` | Satu field per param |
| Query string | `?search=foo` | `?priority=high` |

### 4.3 Filter `completed` — Konversi String → Boolean

Query string selalu **string**. Backend mengonversi:

```typescript
where.completed = completed === 'true';
```

| `?completed=` | Masuk `where`? | Nilai |
|----------------|----------------|-------|
| `true` | ✅ | `true` |
| `false` | ✅ | `false` |
| tidak ada / `''` | ❌ (abaikan) | — |

Pengecekan `completed !== ''` mencegah filter salah saat param kosong dikirim.

### 4.4 Kombinasi Filter (AND)

Semua kondisi di objek `where` digabung dengan **AND**:

```
?search=work&category_id=1&priority=high&completed=false
```

**SQL konsep:**

```sql
WHERE title LIKE '%work%'
  AND category_id = '1'
  AND priority = 'high'
  AND completed = false
```

Hanya todo yang memenuhi **semua** kriteria yang dihitung di `count` dan muncul di `rows`.

---

## 5. Pagination + Filter Bersamaan

Filter diterapkan **sebelum** limit/offset:

```
1. Filter semua baris yang cocok (WHERE)
2. Hitung total (COUNT)           → pagination.total
3. Ambil slice halaman (LIMIT/OFFSET) → data[]
```

**Contoh:** 47 todo dengan `priority=high`, `limit=10`, `page=2`:

- `total` = 47
- `total_pages` = 5
- `offset` = 10
- `data.length` ≤ 10

```mermaid
sequenceDiagram
    participant C as Client
    participant API as getTodos
    participant DB as Database

    C->>API: GET /todos?page=2&priority=high&search=api
    API->>API: where = { title LIKE, priority = high }
    API->>API: offset = 10, limit = 10
    API->>DB: COUNT WHERE ...
    DB-->>API: count = 47
    API->>DB: SELECT LIMIT 10 OFFSET 10
    DB-->>API: 10 rows
    API-->>C: { data, pagination: { total: 47, total_pages: 5, ... } }
```

---

## 6. Diagram Keputusan Backend

```mermaid
flowchart TD
    Start[GET /api/todos] --> P[Parse page, limit]
    P --> O[offset = page-1 * limit]
    O --> W{Ada search?}
    W -->|Ya| W1[where.title LIKE %search%]
    W -->|Tidak| W2[Lewati]
    W1 --> F1{Ada category_id?}
    W2 --> F1
    F1 -->|Ya| F1a[where.category_id = value]
    F1 --> F2{Ada priority?}
    F2 -->|Ya| F2a[where.priority = value]
    F2 --> F3{Ada completed?}
    F3 -->|Ya| F3a[where.completed = bool]
    F3a --> Q[findAndCountAll limit offset]
    F2a --> F3
    F1a --> F2
    Q --> R[JSON data + pagination]
```

---

## 7. Edge Case & Keterbatasan

| Skenario | Perilaku saat ini |
|----------|-------------------|
| `page` invalid / NaN | Fallback ke `1` (`|| 1`) |
| `limit` invalid / NaN | Fallback ke `10` |
| `page` lebih besar dari `total_pages` | `data: []`, `total` tetap benar |
| `limit` sangat besar | Tidak dibatasi di backend — bisa diminta hard cap |
| SQL injection di `search` | Sequelize parameterize value — aman dari injection klasik |
| Performance LIKE `%x%` | Full table scan pada `title` tanpa index — OK untuk data kecil |
| Search multi-kolom | Belum ada — hanya `title` |

---

## 8. Perbandingan: Offset vs Cursor Pagination

Aplikasi ini memakai **offset-based** — cocok untuk:

- UI halaman nomor (1, 2, 3…)
- Dataset ukuran sedang
- Perlu `total` dan `total_pages`

**Cursor-based** (alternatif, belum dipakai) cocok untuk feed infinite scroll skala besar — tidak perlu `OFFSET` yang lambat di halaman jauh.

---

## 9. Referensi Kode & Test

| File | Isi |
|------|-----|
| `backend/src/controllers/todoController.ts` | Implementasi `getTodos` |
| `backend/tests/api.test.ts` | Test pagination, search, filter priority/category/completed |
| `frontend/src/context/TodoContext.tsx` | Membangun query string + menyimpan `pagination` |

**Contoh curl:**

```bash
# Halaman 1, 10 item
curl "http://localhost:3000/api/todos?page=1&limit=10"

# Search + filter
curl "http://localhost:3000/api/todos?search=challenge&priority=high&completed=false"

# Halaman 2 dengan filter kategori
curl "http://localhost:3000/api/todos?page=2&limit=10&category_id=1"
```

---

## 10. Ringkasan

| Fitur | Implementasi |
|-------|--------------|
| **Pagination** | `offset = (page-1)*limit`, `findAndCountAll({ limit, offset })` |
| **Total halaman** | `Math.ceil(count / limit)` |
| **Search** | `Op.like` → `title LIKE '%search%'` |
| **Filter field** | Exact match: `category_id`, `priority`, `completed` |
| **Gabungan** | Semua filter AND, lalu slice dengan limit/offset |
| **Urutan** | `created_at DESC` |
