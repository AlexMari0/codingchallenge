# Implementasi Docker dan Pentingnya Teknologi Containerization

Dokumen ini menjelaskan secara mendalam bagaimana **Docker** diimplementasikan dalam aplikasi Industrix Todo, serta alasan mengapa teknologi containerization ini sangat penting dalam pengembangan perangkat lunak modern.

---

## 1. Apa itu Docker & Mengapa Dibutuhkan?

### Definisi Sederhana
Docker adalah sebuah platform open-source yang mendasari teknologi **containerization**. Berbeda dengan Virtual Machine (VM) tradisional yang mensimulasikan seluruh sistem operasi (OS) beserta hardware-nya (sehingga sangat lambat dan memakan banyak resource), Docker melakukan virtualisasi pada level *operating system kernel*. 

Docker membungkus aplikasi beserta seluruh dependensinya (kode, runtime, library sistem, konfigurasi, dll.) ke dalam satu unit terisolasi yang disebut **Container**.

```
+-------------------------------------------------+
|                    APLIKASI                     |
+-------------------------------------------------+
|                CONTAINER ENGINE                 |
+-------------------------------------------------+
|                 SISTEM OPERASI                  |
+-------------------------------------------------+
|                    HARDWARE                     |
+-------------------------------------------------+
```

### Mengapa Teknologi Docker Dibutuhkan?
Pengembangan aplikasi secara tradisional seringkali menghadapi kendala "Work on My Machine" (berjalan lancar di laptop developer A, tapi error di laptop developer B atau server production). Docker memecahkan masalah ini dengan memberikan beberapa keunggulan utama:

1. **Konsistensi Environment (Environment Consistency)**
   Setiap container berjalan pada lingkungan yang identik dari tahap development, testing, hingga production. Versi runtime Node.js, database PostgreSQL, system library, dan konfigurasi lainnya dijamin persis sama di mana pun ia dijalankan.

2. **Isolasi Penuh (Isolation)**
   Aplikasi dan layanannya (seperti database PostgreSQL) terisolasi secara aman dari sistem host dan container lainnya. Anda tidak perlu mengotori sistem lokal (laptop) Anda dengan menginstal database engine secara native, melakukan konfigurasi service, atau mengelola konflik port secara manual.

3. **Kemudahan Konfigurasi (Easy Setup / Portability)**
   Dengan Docker, tim developer baru dapat menjalankan database PostgreSQL versi spesifik (dalam kasus ini Postgres 15 Alpine) lengkap dengan user, password, nama database, persistent volume, dan healthcheck hanya menggunakan satu baris perintah: `docker-compose up -d`. Tidak perlu download installer PostgreSQL, mengonfigurasi pgAdmin, atau mengatur konfigurasi firewall lokal.

4. **Skalabilitas dan Efisiensi Resource**
   Container sangat ringan (ukuran megabyte) dibandingkan Virtual Machine (ukuran gigabyte). Mereka dapat dinyalakan atau dimatikan dalam hitungan detik, memungkinkan autoscaling yang efisien pada platform cloud seperti AWS ECS, Google Cloud Run, Kubernetes, atau VPS cloud lainnya.

---

## 2. Implementasi Docker dalam Aplikasi

Dalam proyek **Industrix Todo App**, Docker saat ini diimplementasikan untuk menyediakan database **PostgreSQL** yang andal untuk lingkungan simulasi production. 

Aplikasi ini menggunakan pendekatan **Hybrid-Docker** (Docker Hanya Database), di mana:
- Database PostgreSQL berjalan di dalam Docker Container.
- Frontend (React + Vite) dan Backend (Express + TS) berjalan secara native pada mesin *host* (laptop Anda) untuk mempermudah proses development.

### Arsitektur Aliran Koneksi
Berikut adalah diagram visual yang menunjukkan bagaimana frontend, backend, dan database container saling berinteraksi:

```mermaid
graph TD
    subgraph Host Machine [Host Machine / Mesin Developer]
        FE[Frontend: React + Vite<br>Port 5173] -->|API Requests| BE[Backend: Express + TS<br>Port 3000]
        BE -->|Koneksi Database<br>Port 5432:5432| PortForward[Port Forwarding: localhost:5432]
    end

    subgraph Docker Container Environment [Lingkungan Docker]
        PortForward -->|Mengarahkan ke| PG_DB[(PostgreSQL 15 Container<br>industrix-db)]
        PG_DB <--> Volume[(Persistent Volume:<br>postgres_data)]
    end
    
    style Host Machine fill:#f9f9f9,stroke:#333,stroke-width:2px;
    style Docker Container Environment fill:#e1f5fe,stroke:#0288d1,stroke-width:2px;
    style PG_DB fill:#b3e5fc,stroke:#03a9f4,stroke-width:2px;
    style Volume fill:#c8e6c9,stroke:#4caf50,stroke-width:2px;
```

---

## 3. Bedah File `docker-compose.yml`

File `docker-compose.yml` yang terletak di root direktori proyek mendefinisikan infrastruktur database aplikasi. Berikut adalah penjelasan baris demi baris dari konfigurasi tersebut:

```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    container_name: industrix-db
    environment:
      POSTGRES_USER: industrix_user
      POSTGRES_PASSWORD: industrix_password
      POSTGRES_DB: industrix_todo
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U industrix_user -d industrix_todo"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
```

### Penjelasan Elemen-Elemen Kritis:

| Direktif | Nilai / Contoh | Penjelasan Teknis |
| :--- | :--- | :--- |
| **`image`** | `postgres:15-alpine` | Menentukan base image resmi PostgreSQL versi 15 yang berbasis **Alpine Linux**. Alpine dipilih karena ukurannya yang sangat kecil (~10-15MB) sehingga hemat bandwidth dan memiliki celah keamanan minimum. |
| **`container_name`** | `industrix-db` | Memberikan nama permanen pada container yang berjalan agar mudah dilacak saat menggunakan perintah `docker ps` atau membaca logs. |
| **`environment`** | `POSTGRES_USER`, dll. | Variabel lingkungan wajib untuk mengonfigurasi database baru saat container pertama kali dinyalakan. Ini mencakup username default, password, dan nama database awal. |
| **`ports`** | `"5432:5432"` | Formatnya adalah `"PORT_HOST:PORT_CONTAINER"`. Ini memetakan port `5432` di dalam container ke port `5432` di laptop developer. Sehingga, backend Express yang berjalan native dapat terhubung via `localhost:5432`. |
| **`volumes`** | `postgres_data:...` | **Sangat Krusial!** Kontainer bersifat *stateless* (data akan hilang saat container dihapus). Penggunaan volume menjamin data PostgreSQL disimpan secara persisten di disk laptop Anda dan tidak hilang meskipun Anda mematikan container. |
| **`healthcheck`** | `pg_isready` | Mekanisme untuk memantau kesehatan database. Docker akan terus menguji koneksi PostgreSQL setiap 5 detik menggunakan tool bawaan `pg_isready`. Layanan lain di kemudian hari dapat diatur untuk "menunggu" sampai database berstatus `healthy` sebelum mereka menyala. |

---

## 4. Analisis Keputusan Desain: Mengapa Hanya Database yang Di-container-kan?

Seperti yang didokumentasikan di [technical-decisions.md](technical-decisions.md#7-devops--tooling), keputusan untuk **hanya meng-container-kan database** dan membiarkan backend serta frontend berjalan secara native merupakan keputusan taktis yang sangat baik untuk fase pengembangan (development phase).

### Kelebihan Pendekatan Hybrid-Docker ini:
1. **Developer Experience (DX) yang Superior**: 
   Menjalankan React/Vite dan Express/TS secara native pada host memungkinkan **Hot Module Replacement (HMR)** berjalan instan tanpa adanya overhead filesystem sync antara host dan container (terutama di macOS yang memiliki overhead IO sync jika menggunakan shared volume).
2. **Siklus Debugging yang Lebih Cepat**: 
   Developer dapat langsung menggunakan debugger node, breakpoint VS Code, atau `console.log` secara langsung tanpa harus melakukan attach debugger ke dalam Docker container.
3. **Instalasi Dependensi yang Cepat**: 
   Perubahan pada `package.json` dan `npm install` berjalan langsung di laptop yang jauh lebih cepat daripada membangun ulang (rebuild) Docker Image setiap ada dependensi baru.

### Kapan Kita Harus Meng-container-kan Seluruh Stack (Frontend & Backend)?
Ketika aplikasi siap untuk dideploy ke server staging atau production, kita sebaiknya membuat **Dockerfile** untuk Frontend (menggunakan multi-stage build dengan Nginx untuk menyajikan build static React) dan **Dockerfile** untuk Backend (menggunakan lightweight Node Alpine image), lalu menggabungkannya dalam sebuah `docker-compose.prod.yml`.

---

## 5. Panduan Operasional Docker

Berikut adalah perintah-perintah penting yang dapat digunakan untuk mengelola container database pada proyek ini:

### 1. Menjalankan Database
Jalankan perintah ini di root direktori proyek untuk mengunduh image PostgreSQL (jika belum ada) dan menyalakan container di background (detached mode):
```bash
docker-compose up -d
```

### 2. Memeriksa Status Container
Pastikan container berjalan dengan sukses dan periksa port yang terbuka:
```bash
docker ps
```
Anda akan melihat output seperti ini:
```
CONTAINER ID   IMAGE                COMMAND                  STATUS                   PORTS                    NAMES
a1b2c3d4e5f6   postgres:15-alpine   "docker-entrypoint.s…"   Up 2 minutes (healthy)   0.0.0.0:5432->5432/tcp   industrix-db
```

### 3. Melihat Log Database
Jika terjadi kendala koneksi dari backend, periksa log langsung dari PostgreSQL:
```bash
docker logs -f industrix-db
```

### 4. Menghentikan Database
Hentikan kontainer database secara aman tanpa menghapus data Anda:
```bash
docker-compose down
```

> [!NOTE]
> Perintah `docker-compose down` hanya menghentikan container, data database Anda tetap aman di volume `postgres_data`. Jika Anda ingin menghapus seluruh database beserta datanya untuk memulai dari awal, gunakan perintah `docker-compose down -v` (opsi `-v` akan menghapus volume persisten).

---

## 6. Bagaimana Hubungannya dengan Konfigurasi Database Aplikasi?

Konfigurasi database Express backend diatur di file `backend/config/config.json`. Aplikasi menggunakan SQLite untuk development lokal sederhana, tetapi siap beralih ke PostgreSQL (Docker) dengan mengganti lingkungan (`NODE_ENV`):

```json
  "production": {
    "username": "industrix_user",
    "password": "industrix_password",
    "database": "industrix_todo",
    "host": "db",
    "dialect": "postgres"
  }
```

> [!TIP]
> Jika Anda menjalankan backend Express secara **native** di laptop (bukan di dalam network Docker), ubah `"host": "db"` di atas menjadi `"host": "127.0.0.1"` atau menggunakan environment variable `DB_HOST=127.0.0.1` karena Express akan mencari database di alamat localhost laptop Anda, bukan nama host internal docker `db`.

---

## Kesimpulan
Docker memberikan jembatan yang kokoh antara kemudahan pengembangan lokal dan stabilitas deployment skala produksi. Dengan menggunakan container untuk PostgreSQL, tim dapat memulai pengembangan aplikasi Industrix Todo tanpa hambatan instalasi database manual yang melelahkan, sekaligus menjamin integritas data dan kemudahan migrasi di masa depan.

---
*Dokumen ini merupakan bagian dari panduan teknis resmi **Industrix Full Stack Engineer Intern Coding Challenge**.*
