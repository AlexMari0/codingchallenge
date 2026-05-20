# Aplikasi Todo Full Stack Industrix

> **Bahasa:** [English](README.md) | **Indonesia** (dokumen ini)

Aplikasi Todo List full-stack premium yang dibangun untuk **Industrix Full Stack Engineer Intern Coding Challenge**.

---

## Fitur yang Diimplementasikan

- **UI/UX Premium**: React + Vite + TypeScript + Ant Design v6, dengan layout Bento Grid asimetris bergaya "Cockpit", glassmorphism, dan animasi scroll-reveal.
- **CRUD Todo Lengkap**: Buat, baca, ubah (lewat drawer Edit), dan hapus (dengan dialog konfirmasi) todo.
- **CRUD Kategori Lengkap**: Buat, edit, dan hapus kategori lewat modal "Categories" dari navigasi dan bilah kontrol.
- **REST API**: Backend Node.js + Express + TypeScript + Sequelize (ORM).
- **Database PostgreSQL**: Tersedia via `docker-compose.yml` untuk setup production-like.
- **Filter Lanjutan**: Filter todo berdasarkan **Kategori**, **Prioritas** (high/medium/low), dan **Status Selesai** (aktif/selesai).
- **Pencarian**: Cari todo berdasarkan judul (`title`).
- **Pagination**: Daftar todo per halaman (10 item) dengan tampilan total.
- **React Context API**: Manajemen state terpusat (`TodoContext`) untuk todos, kategori, filter, dan pagination.
- **Test Backend**: Suite Jest + Supertest (**21 test**) mencakup CRUD, validasi, search, pagination, dan edge case.
- **Docker**: `docker-compose.yml` untuk container PostgreSQL.
- **TypeScript**: Dipakai di frontend (strict) dan backend.
- **Migrasi Database**: File SQL migrasi (`up` / `down`) di `backend/migrations/`.
- **Seed Data**: Data contoh kategori dan todo di `backend/seeders/`.

---

## Instalasi & Menjalankan Aplikasi

Panduan untuk anggota tim baru tanpa konteks proyek sebelumnya.

### Prasyarat

- **Node.js** v18 atau lebih baru ([nodejs.org](https://nodejs.org))
- **npm** (terinstal bersama Node.js)
- **Docker Desktop** ([docker.com](https://www.docker.com/products/docker-desktop)) — opsional, untuk PostgreSQL

### 1. Clone Repository

```bash
git clone <url-repo-anda>
cd codingchallenge
```

### 2. Setup Database (Docker — opsional)

Untuk environment production atau PostgreSQL lokal:

```bash
docker-compose up -d
```

Ini menjalankan PostgreSQL 15 di port `5432` dengan:

- **Database:** `industrix_todo`
- **User:** `industrix_user`
- **Password:** `industrix_password`

Verifikasi container berjalan:

```bash
docker ps
```

Anda harus melihat `industrix-db` dalam daftar.

> **Catatan development:** Secara default, `backend/config/config.json` memakai **SQLite** (`./database.sqlite`) untuk mode `development`. Server menjalankan `sequelize.sync()` otomatis saat `npm run dev` — tidak perlu migrasi manual untuk dev lokal.

### 3. Setup Backend

```bash
cd backend
npm install
npm run dev
```

Backend berjalan di **http://localhost:3000**.

File migrasi SQL di `migrations/001_create_schema.up.sql` / `.down.sql` mendokumentasikan schema resmi dan dapat dijalankan manual via `psql` atau Sequelize CLI.

### 4. (Opsional) Muat Seed Data

```bash
cd backend
npx sequelize-cli db:seed:all
```

### 5. Setup Frontend

Buka **terminal baru**:

```bash
cd frontend
npm install
npm run dev
```

Frontend berjalan di **http://localhost:5173**. Buka URL tersebut di browser.

---

## Menjalankan Test

```bash
cd backend
npm test
```

Suite test memakai database **SQLite in-memory** (`NODE_ENV=test`) sehingga Docker tidak diperlukan. Test berjalan terisolasi dan database di-reset setiap run.

---

## Dokumentasi API

**Base URL:** `http://localhost:3000/api`

### Todos

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| `GET` | `/todos` | Daftar todo dengan pagination & filter |
| `POST` | `/todos` | Buat todo baru |
| `GET` | `/todos/:id` | Detail satu todo |
| `PUT` | `/todos/:id` | Update todo |
| `DELETE` | `/todos/:id` | Hapus todo |
| `PATCH` | `/todos/:id/complete` | Toggle status selesai |

**Query params untuk `GET /todos`:**

- `page` (default: 1)
- `limit` (default: 10)
- `search` — filter substring pada `title`
- `category_id` — filter kategori
- `priority` — `high` | `medium` | `low`
- `completed` — `true` | `false`

**Body request Todo:**

```json
{
  "title": "Selesaikan challenge",
  "description": "Deskripsi opsional",
  "category_id": 1,
  "priority": "high",
  "due_date": "2024-08-03T23:59:59Z"
}
```

**Contoh response Todo (list):**

```json
{
  "data": [{
    "id": 1,
    "title": "Selesaikan challenge",
    "description": "Bangun aplikasi todo full-stack",
    "completed": false,
    "category": { "id": 1, "name": "Work", "color": "#6366f1" },
    "priority": "high",
    "due_date": "2024-08-03T23:59:59Z",
    "created_at": "2024-07-31T10:00:00Z",
    "updated_at": "2024-07-31T10:00:00Z"
  }],
  "pagination": {
    "current_page": 1,
    "per_page": 10,
    "total": 25,
    "total_pages": 3
  }
}
```

### Categories

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| `GET` | `/categories` | Daftar semua kategori |
| `POST` | `/categories` | Buat kategori baru |
| `PUT` | `/categories/:id` | Update kategori |
| `DELETE` | `/categories/:id` | Hapus kategori |

**Body request Category:**

```json
{
  "name": "Work",
  "color": "#6366f1"
}
```

---

## Dokumentasi Tambahan

Dokumentasi teknis lengkap dalam Bahasa Indonesia ada di folder [`docs/`](docs/):

| Dokumen | Isi |
|---------|-----|
| [alur-aplikasi.md](docs/alur-aplikasi.md) | Alur frontend → backend → database → response |
| [react-architecture.md](docs/react-architecture.md) | Hooks, Context API, struktur komponen |
| [api-review.md](docs/api-review.md) | Review REST, status code, error handling |
| [database-schema.md](docs/database-schema.md) | Relasi tabel, query, migrasi |
| [pagination-and-search.md](docs/pagination-and-search.md) | Pagination offset/limit & filter LIKE |
| [technical-decisions.md](docs/technical-decisions.md) | Keputusan teknis & trade-off |
| [testing-guide.md](docs/testing-guide.md) | Unit/integration test & Postman |
| [docker.md](docs/docker.md) | Penjelasan implementasi Docker & pentingnya containerization |

---

## Pertanyaan Teknis (Technical Questions)

### Desain Database

**1. Tabel database apa yang dibuat dan mengapa?**

Dua tabel: `categories` dan `todos`.

- **`categories`**: Menyimpan kategori task (`id`, `name`, `color`, `created_at`, `updated_at`). Pengguna bisa membuat grup kustom (mis. Work, Personal, Shopping).
- **`todos`**: Data task utama (`id`, `title`, `description`, `completed`, `priority`, `due_date`, `category_id`, `created_at`, `updated_at`).
- **Relasi:** One-to-Many — satu kategori punya banyak todo. `category_id` di `todos` adalah foreign key ke `categories.id` dengan **`ON DELETE SET NULL`** (hapus kategori tidak menghapus todo, hanya melepaskan kategori).
- **Alasan struktur:** Desain ternormalisasi menghindari duplikasi data dan memungkinkan kategori dikelola secara independen.

**2. Bagaimana pagination dan filtering ditangani di database?**

- **Query:** Sequelize `findAndCountAll`. Filter dibangun dinamis — `search` memakai `Op.like` (`%nilai%`), sedangkan `priority`, `category_id`, dan `completed` memakai exact match.
- **Pagination:** `limit` dan `offset` (`(page - 1) * limit`) di level database agar hanya subset data yang di-fetch.
- **Index:** FK `category_id` ter-index otomatis di PostgreSQL. Kolom `priority` dan `completed` akan mendapat manfaat dari index tambahan di production.

---

### Keputusan Teknis

**1. Bagaimana responsive design diimplementasikan?**

- **Breakpoint utama:** `< 768px` (tablet/mobile), memakai grid responsif Ant Design dan media query CSS kustom.
- **Adaptasi:** Desktop memakai grid Bento 12 kolom dengan span asimetris (kartu hero 8 kolom, sekunder 4 kolom). Di bawah 768px, `grid-column: span 12` menumpuk kartu vertikal. Drawer "New Task" dan modal Categories tetap nyaman di mobile.
- **Komponen Ant Design:** `Row`/`Col`, `Space` dengan `wrap`, dan `Drawer` untuk form.

**2. Bagaimana struktur komponen React?**

- **Hierarki:**
  - `main.tsx` — `ConfigProvider` (tema) dan `AntdApp`
  - `App.tsx` — root: `TodoProvider`, `FloatingNav`, filter, Bento Grid, drawer/modal
  - `components/` — komponen reusable: `PremiumCard`, `PremiumButton`, `EyebrowTag`, `FloatingNav`
  - `context/TodoContext.tsx` — state server, filter, pagination, semua panggilan API
- **State management:** Context API + `useCallback` + `useEffect` agar `fetchTodos` berjalan ulang saat `filters` berubah.
- **Filter/pagination:** Objek `filters` (`page`, `search`, `category_id`, `priority`, `completed`) di Context.

**3. Arsitektur backend yang dipilih dan alasannya?**

- **Stack:** Node.js + Express + TypeScript — development cepat, dukungan TypeScript baik.
- **Struktur kode:**
  - `routes/index.ts` — pemetaan HTTP ke controller
  - `controllers/` — logika bisnis & response JSON
  - `models/` — definisi Sequelize + asosiasi
  - `config/database.ts` — koneksi multi-environment
- **Error handling:** `try/catch` per controller → `{ error: "..." }` + status 400/404/500.

**4. Bagaimana validasi data ditangani?**

- **Lapisan:** Frontend (Ant Design Form rules) + backend (cek di controller).
- **Aturan:** `title` wajib untuk todo; `name` wajib untuk kategori → `400 Bad Request` jika kosong.
- **Alasan:** Frontend untuk UX instan; backend sebagai lapisan otoritatif (mencegah data invalid lewat API langsung).

---

### Testing & Kualitas

**1. Apa yang dipilih untuk di-test dan mengapa?**

- **Jest** + **Supertest** untuk integration test terhadap route API.
- **Cakupan:** CRUD penuh Todos & Categories (**21 test**), termasuk:
  - Validasi gagal (field wajib kosong → 400)
  - Resource tidak ditemukan (id invalid → 404)
  - Metadata pagination
  - Filter search & priority/category/completed
  - Toggle completion (on → off)
- **Struktur:** `describe` per fitur; database **SQLite in-memory** agar cepat dan terisolasi.

**2. Jika ada waktu lebih, apa yang akan diperbaiki atau ditambahkan?**

- **Technical debt:** Validasi backend dengan **Zod**; test frontend dengan React Testing Library.
- **Fitur:** Drag-and-drop urutan todo, notifikasi due date, kartu analitik completion rate, operasi bulk (hapus semua yang selesai).
- **Refactor:** Pecah `App.tsx` menjadi `TodoGrid`, `TodoHeader`, `FilterBar`.

---

## Struktur Proyek

```
codingchallenge/
├── frontend/          # React + Vite + TypeScript
├── backend/           # Express + Sequelize + TypeScript
├── docs/              # Dokumentasi teknis (Bahasa Indonesia)
├── docker-compose.yml # PostgreSQL
├── README.md          # Dokumentasi (English)
└── README.id.md       # Dokumentasi (Indonesia)
```
