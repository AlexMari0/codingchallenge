# Keputusan Teknis & Trade-off

Dokumen ini menjelaskan **alasan di balik pilihan teknologi** dalam aplikasi Industrix Todo. Setiap bagian membandingkan alternatif yang realistis, kelebihan/kekurangan, dan **mengapa opsi yang dipakai menang** dalam konteks coding challenge ini.

Format setiap keputusan:

- **Konteks** — masalah yang harus diselesaikan  
- **Opsi** — pilihan yang dipertimbangkan  
- **Keputusan** — yang dipilih di codebase  
- **Alasan** — mengapa ini yang terbaik *untuk proyek ini*

---

## 1. Stack & Arsitektur Umum

### 1.1 Monorepo Frontend + Backend Terpisah

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **Repo terpisah `frontend/` + `backend/`** ✅ | Jelas boundary, deploy independen, cocok challenge full-stack | Tidak share types otomatis antar package |
| Monorepo Nx/Turborepo | Share types, satu CI | Setup lebih berat untuk scope todo app |
| Full-stack framework (Next.js API routes) | Satu deploy | Backend kurang eksplisit untuk demo REST |

**Keputusan:** Folder `frontend/` dan `backend/` dalam satu repository.

**Alasan:** Challenge menilai kemampuan **REST API terpisah** dan **SPA React**. Struktur ini mempermudah reviewer menjalankan backend dan frontend secara independen.

---

### 1.2 TypeScript di Seluruh Stack

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **TypeScript** ✅ | Type safety, autocomplete, refactor aman | Sedikit overhead setup |
| JavaScript murni | Lebih cepat menulis awal | Error runtime, sulit maintain |

**Keputusan:** TypeScript di frontend (`strict`) dan backend.

**Alasan:** Model `Todo`, `Category`, `Pagination` di `frontend/src/types` dan interface Sequelize mengurangi bug integrasi API. Standar industri untuk role full-stack.

---

## 2. Frontend

### 2.1 React + Vite vs Create React App vs Next.js

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **Vite + React** ✅ | Dev server cepat, HMR, config minimal | Tidak ada SSR/SSG bawaan |
| Create React App | Familiar | Deprecated, lambat |
| Next.js | SSR, routing file-based | Overkill untuk SPA todo tanpa SEO |

**Keputusan:** `vite` + `@vitejs/plugin-react`.

**Alasan:** Aplikasi adalah **client-side SPA** (`localhost:5173`) yang memanggil API eksternal. Tidak perlu SSR. Vite memberikan DX terbaik untuk scope ini.

---

### 2.2 Ant Design vs Material UI vs CSS Murni

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **Ant Design v6** ✅ | Form, Table, Drawer, Modal siap pakai; tema gelap | Bundle besar, look "enterprise" |
| MUI | Fleksibel, populer | Styling lebih verbose untuk custom aesthetic |
| Tailwind + headless | Kontrol penuh desain | Waktu implementasi UI lebih lama |

**Keputusan:** Ant Design + komponen custom tipis (`PremiumCard`, `PremiumButton`).

**Alasan:** Challenge butuh **CRUD lengkap dengan form, filter, pagination** — Ant Design menghemat waktu. Komponen premium menambah diferensiasi visual tanpa membangun design system dari nol.

---

### 2.3 Context API vs Redux vs Zustand vs TanStack Query

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **React Context (`TodoContext`)** ✅ | Built-in, cukup untuk state global sedang | Re-render semua consumer saat value berubah; tidak ada cache/query bawaan |
| Redux Toolkit | Predictable, DevTools | Boilerplate untuk app kecil |
| Zustand | Ringan, sedikit boilerplate | Dependency tambahan |
| **TanStack Query** | Cache, refetch, loading state otomatis | Learning curve; overkill jika tidak dipakai penuh |

**Keputusan:** Satu `TodoProvider` dengan `useState`, `useCallback`, `useEffect` untuk fetch.

**Alasan:**
- State global terbatas: todos, categories, filters, pagination
- Tidak ada kebutuhan time-travel debugging
- Context memenuhi requirement challenge secara eksplisit
- `useCallback` pada `fetchTodos` mencegah loop `useEffect`

**Trade-off yang diterima:** Setiap perubahan `filters` memicu fetch ulang — belum ada debounce pada search. Untuk production, TanStack Query + debounce akan lebih optimal.

---

### 2.4 `fetch` Native vs Axios

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **`fetch` API** ✅ | Zero dependency, cukup untuk JSON REST | Tidak auto-parse error; tidak ada interceptor bawaan |
| Axios | Interceptor, timeout, transform response | Dependency tambahan |

**Keputusan:** `fetch` di semua method `TodoContext`.

**Alasan:** Semua endpoint mengembalikan JSON sederhana; tidak perlu upload file atau retry kompleks. Mengurangi dependensi frontend.

---

### 2.5 Komponen di `App.tsx` vs File Terpisah per Feature

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **Modal/Drawer inline di `App.tsx`** ✅ (saat ini) | Satu file untuk review cepat; sedikit navigasi file | File ~490 baris, sulit di-maintain jangka panjang |
| Split `pages/`, `features/` | Maintainable, testable per komponen | Lebih banyak file untuk challenge kecil |

**Keputusan:** `CategoryModal`, `EditTodoDrawer`, `TodoApp` masih di `App.tsx`; hanya design system di `components/`.

**Alasan:** Prioritas **menyelesaikan fitur lengkap** dalam waktu challenge. README mencatat refactor ke `TodoGrid`, `FilterBar` sebagai technical debt.

---

### 2.6 Props vs Context untuk Data Spesifik

| Skenario | Pilihan | Alasan |
|----------|---------|--------|
| `todos`, `filters`, CRUD | **Context** | Dipakai di grid, filter, nav, modal |
| `onManageCategories` ke `FloatingNav` | **Props** | Satu callback; parent yang pegang state modal |
| `todo` ke `EditTodoDrawer` | **Props** | Scope edit satu item; tidak perlu global |

**Prinsip:** Context untuk data **lintas banyak cabang tree**; props untuk **kontrak parent → child langsung**.

---

## 3. Backend

### 3.1 Express vs Fastify vs NestJS

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **Express 5** ✅ | Ekosistem besar, familiar, Supertest integration mudah | Tidak opinionated; struktur manual |
| Fastify | Lebih cepat, schema validation | Kurva belajar untuk tim yang biasa Express |
| NestJS | DI, modul, enterprise pattern | Banyak boilerplate untuk CRUD sederhana |

**Keputusan:** Express + routing manual (`routes` → `controllers` → `models`).

**Alasan:** Layered architecture cukup jelas untuk demo REST tanpa framework berat. Cocok waktu development terbatas.

---

### 3.2 Struktur routes → controllers → models

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **3-layer terpisah** ✅ | Separation of concerns, mudah di-test per layer | Sedikit file lebih banyak |
| Logic di routes | Cepat prototipe | Sulit di-test dan di-reuse |

**Keputusan:**
- `routes/index.ts` — pemetaan HTTP saja  
- `controllers/*.ts` — validasi, response, status code  
- `models/*.ts` — schema Sequelize  

**Alasan:** Pola standar yang scalable jika tim bertambah.

---

### 3.3 Sequelize ORM vs Prisma vs Raw SQL

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **Sequelize** ✅ | `findAndCountAll`, associations, multi-dialect | API verbose; migrasi kurang ergonomis vs Prisma |
| Prisma | Type-safe schema, DX migrasi modern | Perlu generate client; refactor model |
| Raw SQL (pg) | Performa & kontrol penuh | Banyak boilerplate CRUD |

**Keputusan:** Sequelize dengan model `Todo` / `Category` dan asosiasi `belongsTo` / `hasMany`.

**Alasan:**
- Pagination + dynamic `where` + `include` (JOIN) dalam satu call (`findAndCountAll`)
- Satu codebase bisa jalan di **SQLite (test)** dan **PostgreSQL (production)**

---

### 3.4 Validasi Manual vs Zod / Joi

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **`if (!title)` di controller** ✅ | Sederhana, tanpa dependency | Tidak scalable; pesan error tidak terstandar |
| Zod / Joi | Schema reusable, error terstruktur | Setup middleware tambahan |

**Keputusan:** Validasi minimal di controller + Ant Design Form rules di frontend.

**Alasan:** Hanya dua field wajib (`title`, `name`). Cukup untuk challenge; README menyebut Zod sebagai improvement.

**Prinsip yang tetap diterapkan:** Validasi **dua lapisan** — frontend untuk UX, backend untuk otoritatif (client bisa bypass UI).

---

### 3.5 Error Handling per Controller vs Global Middleware

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **`try/catch` per handler** ✅ | Eksplisit per endpoint; mudah dibaca pemula | Duplikasi pola |
| Middleware `errorHandler` global | DRY, logging terpusat | Perlu custom error class |

**Keputusan:** Setiap export controller dibungkus `try/catch` → `{ error: "..." }` + status 400/404/500.

**Alasan:** Transparan untuk reviewer; tidak ada magic middleware. Trade-off: belum ada logging `console.error(error)` di catch.

---

### 3.6 Tanpa Autentikasi (401/403)

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **Tanpa auth** ✅ | Scope sederhana; fokus CRUD & UI | API terbuka jika di-deploy publik |
| JWT + middleware | Production-ready | Waktu implementasi signifikan |

**Keputusan:** Tidak ada login, token, atau `401 Unauthorized`.

**Alasan:** Requirement challenge adalah todo app, bukan auth system. Menambah auth tanpa requirement mengurangi waktu untuk fitur inti.

---

## 4. Database & Schema

### 4.1 PostgreSQL vs MongoDB vs SQLite Saja

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **PostgreSQL (production)** ✅ | Relasi FK, ACID, cocok data terstruktur | Perlu Docker/service |
| MongoDB | Fleksibel schema | Relasi category-todo kurang natural |
| SQLite saja | Zero setup | Kurang representatif untuk production full-stack |

**Keputusan:** PostgreSQL via `docker-compose.yml`; SQLite untuk dev file & test in-memory.

**Alasan:** Model relasional (category → todos) map natural ke SQL. Docker menunjukkan kemampuan setup environment.

---

### 4.2 SQLite Dev/Test vs PostgreSQL Semua Environment

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **SQLite dev + test, Postgres prod** ✅ | Test cepat (`:memory:`); dev tanpa Docker | Perilaku SQL bisa sedikit beda (LIKE, types) |
| Postgres di semua env | Parity sempurna | Test lebih lambat; wajib Docker saat develop |

**Keputusan:** `config.json` — `development` → SQLite file, `test` → `:memory:`, `production` → Postgres.

**Alasan:** Jest suite **17 test** jalan cepat dan terisolasi tanpa container. Trade-off: sesekali perlu verifikasi di Postgres untuk edge case dialect.

---

### 4.3 `sequelize.sync()` vs Migrasi Saja

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **`sync()` di dev + migrasi SQL** ✅ | Dev cepat: jalankan `npm run dev` tanpa CLI | Dua sumber kebenaran schema |
| Hanya migrasi | Satu pipeline schema | Wajib `db:migrate` setiap setup |

**Keputusan:**
- `server.ts`: `sequelize.sync()` jika `NODE_ENV !== 'production'`
- `migrations/001_create_schema.up.sql` + Sequelize CLI untuk dokumentasi & production

**Alasan:** Balance antara DX developer baru dan best practice schema versioned untuk review.

---

### 4.4 Schema Terpisah (Normalized) vs Satu Tabel Todo

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **`categories` + `todos` dengan FK** ✅ | Tidak duplikasi nama/warna; CRUD kategori independen | Perlu JOIN |
| Denormalized (simpan category_name di todo) | Read tanpa JOIN | Update nama kategori → banyak baris |

**Keputusan:** Dua tabel, relasi 1:N.

**Alasan:** Fitur **Manage Categories** membutuhkan entitas kategori first-class.

---

### 4.5 `ON DELETE SET NULL` vs `CASCADE`

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **`ON DELETE SET NULL`** ✅ | Todo tidak hilang saat kategori dihapus | Todo jadi "Uncategorized" |
| `ON DELETE CASCADE` | DB bersih otomatis | Hapus kategori = hapus semua todo — berisiko |

**Keputusan:** Hapus kategori hanya melepaskan `category_id` todo.

**Alasan:** UX lebih aman — user tidak kehilangan task secara tidak sengaja. Frontend memanggil `fetchTodos()` setelah delete category untuk refresh tampilan.

---

## 5. API Design

### 5.1 Offset Pagination vs Cursor Pagination

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **Offset (`page` + `limit`)** ✅ | Mudah untuk UI nomor halaman; butuh `total` | Lambat di offset sangat besar |
| Cursor (`after_id`) | Stabil untuk feed besar | Tidak ada "halaman 3" langsung |

**Keputusan:** `offset = (page - 1) * limit` + metadata `total_pages`.

**Alasan:** Ant Design `Pagination` butuh `total` dan `current_page`. Dataset todo challenge diasumsikan kecil-sedang.

---

### 5.2 Search `LIKE` vs Full-Text Search (FTS)

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **`LIKE '%term%'` pada `title`** ✅ | Implementasi 3 baris; cukup untuk substring | Tidak ranking relevansi; scan penuh tanpa index |
| PostgreSQL FTS / Elasticsearch | Cepat & relevan di skala besar | Infrastruktur & kompleksitas tambahan |

**Keputusan:** `Op.like` hanya di kolom `title`.

**Alasan:** Requirement search by title; volume data demo kecil.

---

### 5.3 `PATCH /todos/:id/complete` vs `PATCH /todos/:id` dengan Body

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **`PATCH .../complete` (toggle)** ✅ | Intent jelas; satu klik di UI tanpa body | Kurang "murni" REST resource |
| `PATCH /todos/:id` `{ completed: true }` | Standar partial update | Client harus tahu state saat ini |

**Keputusan:** Endpoint khusus toggle boolean.

**Alasan:** Checkbox di UI hanya perlu flip — server yang baca `!todo.completed`. Mengurangi race condition client kirim state salah.

---

### 5.4 Response DELETE `200` + Message vs `204 No Content`

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **`200` + `{ message }`** ✅ | Frontend bisa tampilkan konfirmasi dari body | Sedikit payload ekstra |
| `204` | REST idiom untuk sukses tanpa body | Client hanya andalkan status code |

**Keputusan:** `200` dengan `"Todo deleted successfully"`.

**Alasan:** Konsisten dengan pola response JSON aplikasi; test memverifikasi `res.body.message`.

---

### 5.5 CORS Terbuka

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **`cors()` default (allow all)** ✅ | Frontend Vite (5173) ↔ API (3000) langsung jalan | Tidak aman untuk production publik tanpa restrict origin |
| Whitelist origin | Lebih aman | Perlu config per environment |

**Keputusan:** `app.use(cors())` tanpa opsi ketat.

**Alasan:** Development local; challenge tidak require production hardening.

---

## 6. Testing

### 6.1 Jest + Supertest vs Vitest vs E2E Playwright

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **Jest + Supertest (API integration)** ✅ | Test HTTP nyata tanpa browser; cepat | Tidak cover UI React |
| Vitest | Selaras dengan Vite | Backend terpisah tetap pakai Jest umumnya |
| Playwright/Cypress E2E | Cover full stack UI | Lambat, setup lebih kompleks |

**Keputusan:** 17 test di `backend/tests/api.test.ts` — CRUD, validasi, pagination, search, filter.

**Alasan:** Logika bisnis kritis ada di API. Waktu terbatas → prioritas **backend integration tests** yang memberikan confidence tertinggi per jam investasi.

---

### 6.2 SQLite In-Memory untuk Test vs Postgres Test Container

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **SQLite `:memory:`** ✅ | Cepat, `sync({ force: true })` reset bersih | Bukan dialect production |
| Testcontainers Postgres | Parity production | CI lebih lambat, butuh Docker |

**Keputusan:** `NODE_ENV=test` + SQLite in-memory.

**Alasan:** Isolasi penuh antar run; tidak bergantung Docker saat `npm test`.

---

## 7. DevOps & Tooling

### 7.1 Docker Hanya Database vs Full Stack Compose

| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| **Docker = Postgres saja** ✅ | Dev frontend/backend tetap native (HMR cepat) | Tiga terminal (db, api, ui) |
| Compose app + db + nginx | Satu perintah `docker compose up` | Build image lambat; debug UI lebih sulit |

**Keputusan:** `docker-compose.yml` hanya service `db`.

**Alasan:** Developer experience React/Vite dan nodemon lebih baik di host. Postgres tetap terisolasi dan konsisten.

---

## 8. Ringkasan Keputusan (Quick Reference)

| Area | Dipilih | Alternatif utama yang ditolak |
|------|---------|-------------------------------|
| Frontend framework | React + Vite | Next.js |
| UI library | Ant Design | MUI / Tailwind only |
| State global | Context API | Redux, TanStack Query |
| HTTP client | fetch | Axios |
| Backend | Express + TS | NestJS |
| ORM | Sequelize | Prisma, raw SQL |
| DB production | PostgreSQL | MongoDB |
| DB test | SQLite in-memory | Postgres container |
| Schema | 2 tabel normalized | Single table |
| Hapus kategori | SET NULL | CASCADE |
| Pagination | Offset/limit | Cursor |
| Search | LIKE title | Full-text search |
| Toggle complete | PATCH sub-resource | PATCH body |
| Validasi | Manual + Form rules | Zod |
| Auth | Tidak ada | JWT |
| Testing | Jest + Supertest API | E2E UI |
| Docker | DB only | Full stack |

---

## 9. Jika Ada Waktu Lebih (Evolution Path)

Prioritas perbaikan berdasarkan dampak:

1. **TanStack Query** — cache, loading/error state, debounce search  
2. **Zod** — validasi backend terstandar  
3. **Global error middleware** + logging  
4. **Split `App.tsx`** — maintainability  
5. **Index DB** pada `priority`, `completed`  
6. **Auth + CORS whitelist** — jika deploy publik  
7. **React Testing Library** — coverage UI kritis  

Keputusan saat ini dioptimalkan untuk **menyelesaikan requirement challenge dengan kualitas demonstrable**, bukan untuk skala production penuh — dan itu disengaja sebagai trade-off waktu vs kelengkapan.
