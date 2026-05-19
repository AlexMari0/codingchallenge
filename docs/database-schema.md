# Relasi Tabel, Query & Migrasi Schema

Dokumen ini menjelaskan desain database aplikasi Industrix Todo: relasi antar tabel, cara query dijalankan (via Sequelize), dan konsep migrasi schema.

---

## 1. Gambaran Umum

Aplikasi memakai **dua tabel utama** dalam desain **ternormalisasi**:

- **`categories`** — grup/label untuk todo (Work, Personal, dll.)
- **`todos`** — entitas task utama

Database target production: **PostgreSQL** (Docker). Development dan test memakai **SQLite** lewat `backend/config/config.json` + `sequelize.sync()` saat server jalan.

---

## 2. Relasi Antar Tabel

### 2.1 Diagram ER

```mermaid
erDiagram
    categories ||--o{ todos : "has many"
    categories {
        int id PK
        varchar name
        varchar color
        timestamp created_at
        timestamp updated_at
    }
    todos {
        int id PK
        varchar title
        text description
        boolean completed
        int category_id FK
        varchar priority
        timestamp due_date
        timestamp created_at
        timestamp updated_at
    }
```

### 2.2 Jenis Relasi: One-to-Many

| Dari | Ke | Kardinalitas | Arti |
|------|-----|--------------|------|
| `categories` | `todos` | **1 : N** | Satu kategori bisa punya banyak todo |
| `todos` | `categories` | **N : 1** | Satu todo paling banyak satu kategori (atau tanpa kategori) |

**Foreign key:** kolom `todos.category_id` → `categories.id`

**Aturan hapus (`ON DELETE SET NULL`):**

- Menghapus **kategori** → todo yang terhubung **tidak ikut terhapus**
- `category_id` pada todo tersebut di-set **`NULL`** (menjadi "Uncategorized")
- Menghapus **todo** → tidak mempengaruhi baris di `categories`

Definisi di migration SQL:

```sql
category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL
```

### 2.3 Asosiasi di Sequelize

File `backend/src/models/Todo.ts`:

```typescript
Todo.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });
Category.hasMany(Todo, { foreignKey: 'category_id', as: 'todos' });
```

| Asosiasi | Model | Alias | Dipakai di API |
|----------|-------|-------|----------------|
| `belongsTo` | Todo → Category | `category` | ✅ `include` saat fetch todo |
| `hasMany` | Category → Todo | `todos` | Belum dipakai di controller (bisa untuk endpoint nested) |

Response API menyertakan objek nested:

```json
{
  "id": 1,
  "title": "Complete challenge",
  "category_id": 1,
  "category": { "id": 1, "name": "Work", "color": "#6366f1" }
}
```

---

## 3. Struktur Kolom per Tabel

### 3.1 Tabel `categories`

| Kolom | Tipe | Constraint | Keterangan |
|-------|------|------------|------------|
| `id` | SERIAL / INTEGER | PRIMARY KEY, auto-increment | Identitas unik |
| `name` | VARCHAR(255) | NOT NULL | Nama kategori |
| `color` | VARCHAR(50) | DEFAULT `#000000` | Warna hex untuk UI |
| `created_at` | TIMESTAMP | DEFAULT now | Waktu dibuat |
| `updated_at` | TIMESTAMP | DEFAULT now | Waktu terakhir diubah |

### 3.2 Tabel `todos`

| Kolom | Tipe | Constraint | Keterangan |
|-------|------|------------|------------|
| `id` | SERIAL / INTEGER | PRIMARY KEY | Identitas unik |
| `title` | VARCHAR(255) | NOT NULL | Judul task |
| `description` | TEXT | nullable | Deskripsi panjang |
| `completed` | BOOLEAN | DEFAULT `false` | Status selesai |
| `category_id` | INTEGER | FK → `categories.id`, nullable | Kategori opsional |
| `priority` | VARCHAR(50) | DEFAULT `low` | `low` / `medium` / `high` |
| `due_date` | TIMESTAMP | nullable | Deadline |
| `created_at` | TIMESTAMP | DEFAULT now | Waktu dibuat |
| `updated_at` | TIMESTAMP | DEFAULT now | Waktu terakhir diubah |

### 3.3 Mengapa Desain Terpisah (Normalized)?

| Jika digabung (denormalized) | Masalah |
|------------------------------|---------|
| Simpan `category_name` + `category_color` di setiap baris todo | Ubah nama kategori → harus update banyak baris |
| Duplikasi data | Inkonsistensi (satu todo "Work", lain "work ") |

Dengan tabel terpisah + FK, nama/warna kategori disimpan **sekali** di `categories`.

---

## 4. Query di Aplikasi

Query dijalankan melalui **Sequelize ORM** di controller — bukan SQL mentah di production code. ORM menerjemahkan pemanggilan method menjadi SQL.

### 4.1 Ringkasan Query per Operasi API

| Operasi API | Method Sequelize | Tabel utama |
|-------------|------------------|-------------|
| List categories | `Category.findAll` | `categories` |
| List todos + filter + pagination | `Todo.findAndCountAll` | `todos` + JOIN `categories` |
| Detail todo | `Todo.findByPk` + `include` | `todos` + JOIN |
| Create todo | `Todo.create` | `todos` |
| Update todo | `todo.update` | `todos` |
| Delete todo | `todo.destroy` | `todos` |
| Toggle complete | `todo.update` | `todos` |
| CRUD category | `Category.create` / `findByPk` / `update` / `destroy` | `categories` |

---

### 4.2 SELECT — List Todos dengan Filter, Pagination & JOIN

**Kode** (`todoController.ts`):

```typescript
const { count, rows } = await Todo.findAndCountAll({
  where,           // filter dinamis
  limit,
  offset,
  order: [['created_at', 'DESC']],
  include: [{ model: Category, as: 'category' }]
});
```

**SQL setara (contoh dengan filter priority=high, page 1, limit 10):**

```sql
-- Query data
SELECT todos.*, categories.id AS "category.id", categories.name AS "category.name", ...
FROM todos
LEFT OUTER JOIN categories ON todos.category_id = categories.id
WHERE todos.priority = 'high'
ORDER BY todos.created_at DESC
LIMIT 10 OFFSET 0;

-- Query count (untuk pagination)
SELECT COUNT(*) FROM todos WHERE todos.priority = 'high';
```

**Filter dinamis di `where`:**

| Query param | Klausa Sequelize | SQL |
|-------------|------------------|-----|
| `search=foo` | `title: { [Op.like]: '%foo%' }` | `title LIKE '%foo%'` |
| `category_id=1` | `category_id: '1'` | `category_id = 1` |
| `priority=high` | `priority: 'high'` | `priority = 'high'` |
| `completed=true` | `completed: true` | `completed = true` |

**Pagination:**

```
offset = (page - 1) * limit
```

Hanya baris yang diminta yang di-fetch — efisien untuk dataset besar.

---

### 4.3 SELECT — Detail Satu Todo

```typescript
const todo = await Todo.findByPk(id, {
  include: [{ model: Category, as: 'category' }]
});
```

**SQL setara:**

```sql
SELECT todos.*, categories.*
FROM todos
LEFT JOIN categories ON todos.category_id = categories.id
WHERE todos.id = $1;
```

---

### 4.4 SELECT — Semua Categories

```typescript
const categories = await Category.findAll({ order: [['name', 'ASC']] });
```

**SQL setara:**

```sql
SELECT * FROM categories ORDER BY name ASC;
```

---

### 4.5 INSERT — Create Todo / Category

```typescript
const todo = await Todo.create({ title, description, category_id, priority, due_date });
```

**SQL setara:**

```sql
INSERT INTO todos (title, description, category_id, priority, due_date, completed, created_at, updated_at)
VALUES ($1, $2, $3, $4, $5, false, NOW(), NOW())
RETURNING *;
```

---

### 4.6 UPDATE — Ubah Todo / Toggle Complete

```typescript
await todo.update({ title, description, category_id, priority, due_date, completed });
// atau toggle:
await todo.update({ completed: !todo.completed });
```

**SQL setara:**

```sql
UPDATE todos
SET title = $1, description = $2, ..., updated_at = NOW()
WHERE id = $3;
```

---

### 4.7 DELETE — Hapus Todo / Category

```typescript
await todo.destroy();
await category.destroy();
```

**SQL setara:**

```sql
DELETE FROM todos WHERE id = $1;
DELETE FROM categories WHERE id = $1;
```

**Efek hapus kategori** (karena `ON DELETE SET NULL`):

```sql
-- Setelah DELETE FROM categories WHERE id = 1;
-- PostgreSQL otomatis:
UPDATE todos SET category_id = NULL WHERE category_id = 1;
```

---

### 4.8 Alur Query dari Request ke Database

```mermaid
sequenceDiagram
    participant API as Express Controller
    participant ORM as Sequelize
    participant DB as SQLite / PostgreSQL

    API->>ORM: Todo.findAndCountAll({ where, include })
    ORM->>DB: SELECT + JOIN + COUNT
    DB-->>ORM: rows + count
    ORM-->>API: Model instances
    API-->>API: res.json({ data, pagination })
```

---

## 5. Konsep Migrasi Schema

### 5.1 Apa itu Migrasi?

**Migrasi** adalah file versioned yang mendeskripsikan **perubahan struktur database** secara terkontrol dan dapat diulang:

- **`up`** — terapkan perubahan (buat tabel, tambah kolom, index, dll.)
- **`down`** — batalkan perubahan (rollback)

Manfaat:

| Tanpa migrasi | Dengan migrasi |
|---------------|----------------|
| Schema hanya di kepala developer | Schema terdokumentasi di repo |
| Manual `CREATE TABLE` di production | `up` dijalankan konsisten di semua environment |
| Sulit rollback | `down` mengembalikan state sebelumnya |

### 5.2 File Migrasi di Proyek Ini

```
backend/migrations/
├── 001_create_schema.up.sql      # SQL: buat tabel
├── 001_create_schema.down.sql    # SQL: hapus tabel
└── 20260515092812-init-schema.js # Wrapper Sequelize CLI → baca file .sql
```

**`001_create_schema.up.sql`** — definisi kanonis schema:

```sql
CREATE TABLE IF NOT EXISTS categories ( ... );
CREATE TABLE IF NOT EXISTS todos (
  ...
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  ...
);
```

**`001_create_schema.down.sql`** — rollback (urutan penting: hapus child dulu):

```sql
DROP TABLE IF EXISTS todos;
DROP TABLE IF EXISTS categories;
```

**`20260515092812-init-schema.js`** — menjalankan file SQL via Sequelize:

```javascript
async up(queryInterface) {
  const sql = fs.readFileSync('001_create_schema.up.sql', 'utf8');
  await queryInterface.sequelize.query(sql);
}
async down(queryInterface) {
  const sql = fs.readFileSync('001_create_schema.down.sql', 'utf8');
  await queryInterface.sequelize.query(sql);
}
```

### 5.3 Menjalankan Migrasi (Sequelize CLI)

```bash
cd backend
npx sequelize-cli db:migrate      # jalankan semua migrasi "up" yang belum dijalankan
npx sequelize-cli db:migrate:undo # rollback migrasi terakhir ("down")
```

Sequelize mencatat migrasi yang sudah jalan di tabel meta **`SequelizeMeta`**.

### 5.4 Seed Data

File `backend/seeders/20260515-seed-data.js` mengisi data contoh **setelah** schema ada:

```bash
npx sequelize-cli db:seed:all    # insert sample categories + todos
npx sequelize-cli db:seed:undo   # hapus seed
```

Seed **bukan** migrasi — seed mengisi **data**, migrasi mengubah **struktur**.

| | Migrasi | Seed |
|---|---------|------|
| Tujuan | Struktur tabel | Data awal |
| Contoh | `CREATE TABLE` | `INSERT` kategori Work, Personal |
| Rollback | `db:migrate:undo` | `db:seed:undo` |

---

## 6. Dua Cara Schema Dibuat di Proyek Ini

Aplikasi ini memakai **dua mekanisme** — penting dipahami agar tidak bingung:

```mermaid
flowchart TB
    subgraph dev [Development - server.ts]
        A[sequelize.authenticate]
        B[sequelize.sync]
        A --> B
        B --> C[Tabel dibuat dari Model TS jika belum ada]
    end

    subgraph prod [Production / manual]
        D[sequelize-cli db:migrate]
        D --> E[Jalankan 001_create_schema.up.sql]
    end

    subgraph test [Test - api.test.ts]
        F[sequelize.sync force true]
        F --> G[Drop + recreate tiap test suite]
    end
```

### 6.1 `sequelize.sync()` (Development)

Di `backend/src/server.ts` (non-production):

```typescript
await sequelize.sync();
```

- Membaca definisi model TypeScript (`Todo.ts`, `Category.ts`)
- Membuat tabel jika **belum ada**
- **Tidak** mengubah kolom yang sudah ada (tanpa `{ alter: true }`)
- Praktis untuk dev cepat tanpa jalankan CLI

### 6.2 Migrasi SQL (Production / dokumentasi)

- File `.sql` adalah **sumber kebenaran** untuk review schema
- Sintaks PostgreSQL: `SERIAL`, `TIMESTAMP WITH TIME ZONE`
- Dijalankan manual lewat `sequelize-cli` atau `psql` ke Docker Postgres

### 6.3 Konfigurasi Database per Environment

File `backend/config/config.json`:

| Environment | Dialect | Storage / Host |
|-------------|---------|----------------|
| `development` | SQLite | `./database.sqlite` |
| `test` | SQLite | `:memory:` (in-memory) |
| `production` | PostgreSQL | host `db`, DB `industrix_todo` |

Docker Compose (`docker-compose.yml`) menyediakan PostgreSQL untuk production-like setup; README merekomendasikan `docker-compose up -d` lalu backend dev.

---

## 7. Contoh Data Setelah Seed

**categories**

| id | name | color |
|----|------|-------|
| 1 | Work | #6366f1 |
| 2 | Personal | #22c55e |
| 3 | Shopping | #f59e0b |
| 4 | Health | #ef4444 |

**todos** (cuplikan)

| id | title | category_id | priority | completed |
|----|-------|-------------|----------|-----------|
| 1 | Complete coding challenge | 1 | high | false |
| 2 | Review pull requests | 1 | medium | true |
| 3 | Buy groceries | 3 | low | false |

Relasi: todo id=1 → `category_id=1` → join ke categories id=1 ("Work").

---

## 8. Best Practice & Perbaikan ke Depan

| Topik | Kondisi saat ini | Rekomendasi |
|-------|------------------|-------------|
| Index filter | Hanya FK `category_id` (otomatis) | Index pada `priority`, `completed` jika data besar |
| Enum priority | VARCHAR bebas | `ENUM` atau CHECK constraint di migrasi |
| Validasi FK | Error Sequelize → 500 | Tangkap FK error → 400 Bad Request |
| Satu sumber schema | sync + migrasi SQL | Production hanya `db:migrate`, hindari `sync` |
| Migrasi baru | Satu file per perubahan | `002_add_user_id.sql` saat fitur auth ditambah |

---

## 9. Ringkasan

| Konsep | Di aplikasi ini |
|--------|-----------------|
| **Relasi** | `categories` 1:N `todos` via `category_id` |
| **ON DELETE** | Hapus kategori → `category_id` todo jadi NULL |
| **ORM** | Sequelize `belongsTo` / `hasMany` + `include` untuk JOIN |
| **Query utama** | `findAndCountAll`, `findByPk`, `create`, `update`, `destroy` |
| **Migrasi** | `up.sql` / `down.sql` + wrapper JS Sequelize CLI |
| **Seed** | Data contoh kategori & todo |
| **Dev bootstrap** | `sequelize.sync()` saat server start |
| **Test** | `sync({ force: true })` — DB bersih tiap run |
