# React Hooks, Component Architecture & Context API

Dokumen ini menjelaskan bagaimana aplikasi Todo Industrix mengimplementasikan React hooks, arsitektur berbasis komponen, dan Context API — termasuk kapan memakai Context vs props drilling, serta klasifikasi komponen reusable vs page-level.

---

## 1. Arsitektur Berbasis Komponen (Component-Based Architecture)

Aplikasi ini memecah UI menjadi unit-unit kecil yang masing-masing punya tanggung jawab jelas. Setiap komponen menerima **props** (data & callback dari parent) dan mengembalikan **JSX** (tampilan).

### Hierarki Komponen

```
main.tsx
└── ConfigProvider + AntdApp
    └── App (default export)
        └── TodoProvider                    ← Context boundary
            └── TodoApp                     ← Page-level (seluruh halaman)
                ├── FloatingNav             ← Feature component
                ├── PremiumCard, PremiumButton, EyebrowTag  ← Reusable UI
                ├── CategoryModal           ← Feature modal (inline di App.tsx)
                ├── EditTodoDrawer          ← Feature drawer (inline di App.tsx)
                ├── PriorityDot             ← Micro component (inline di App.tsx)
                └── Drawer (Create Todo)    ← Inline di TodoApp
```

### Prinsip Pemisahan yang Dipakai

| Lapisan | Lokasi | Tanggung jawab |
|---------|--------|----------------|
| **Entry** | `main.tsx` | Mount React, tema global Ant Design |
| **Root** | `App.tsx` → `App` | Memasang `TodoProvider` |
| **State server** | `context/TodoContext.tsx` | Data API, filter, pagination, CRUD |
| **Page / feature** | `App.tsx` → `TodoApp`, modal, drawer | Layout halaman, form, interaksi user |
| **Design system** | `components/*.tsx` | UI visual yang bisa dipakai ulang |
| **Types** | `types/index.ts` | Kontrak data TypeScript |

Komponen **tidak** langsung memanggil database — semua komunikasi server terpusat di `TodoContext`, sehingga UI hanya fokus pada tampilan dan event.

---

## 2. Implementasi React Hooks

### 2.1 `useState` — State Lokal UI

Menyimpan data yang hanya relevan untuk satu komponen (bukan data server global).

| File | State | Fungsi |
|------|-------|--------|
| `TodoContext.tsx` | `todos`, `categories`, `pagination`, `loading`, `filters` | Data dari API + filter global |
| `TodoApp` (`App.tsx`) | `createDrawerOpen`, `editingTodo`, `categoryModalOpen` | Buka/tutup drawer & modal |
| `CategoryModal` | `editingCategory`, `color` | Mode edit kategori + warna picker |
| `FloatingNav.tsx` | `open` | Menu navigasi mobile terbuka/tutup |

**Contoh di `TodoApp`:**

```typescript
const [createDrawerOpen, setCreateDrawerOpen] = useState(false);
const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
```

State ini **tidak** perlu di Context karena hanya `TodoApp` yang peduli drawer mana yang terbuka — komponen lain tidak membutuhkannya.

---

### 2.2 `useEffect` — Side Effects

Menjalankan kode setelah render: fetch data, sinkronisasi form, observer DOM.

| Lokasi | Dependency | Perilaku |
|--------|------------|----------|
| `TodoContext` | `[fetchCategories]` | Saat mount → load kategori dari API |
| `TodoContext` | `[fetchTodos]` | Saat `filters` berubah → reload daftar todo |
| `CategoryModal` / `EditTodoDrawer` | `[todo, form]` | Saat `editingTodo` berubah → isi ulang form Ant Design |
| `useScrollReveal` (di `App.tsx`) | `[]` (sekali) | Pasang `IntersectionObserver` untuk animasi scroll |

**Contoh fetch otomatis saat filter berubah:**

```typescript
// filters berubah → fetchTodos (useCallback) ikut berubah → useEffect jalan lagi
useEffect(() => {
  fetchTodos();
}, [fetchTodos]);
```

---

### 2.3 `useCallback` — Stabilkan Fungsi Async

Di `TodoContext.tsx`, `fetchTodos` dan `fetchCategories` dibungkus `useCallback` agar referensi fungsi stabil kecuali dependensinya berubah.

```typescript
const fetchTodos = useCallback(async () => {
  setLoading(true);
  // ... build queryParams dari filters ...
  const res = await fetch(`http://localhost:3000/api/todos?${queryParams}`);
  // ... setTodos, setPagination ...
}, [filters]); // ← hanya dibuat ulang saat filters berubah
```

**Mengapa penting:** `fetchTodos` adalah dependency `useEffect`. Tanpa `useCallback`, fungsi baru dibuat setiap render → `useEffect` bisa loop tak terbatas.

---

### 2.4 Context API — `createContext`, `Provider`, `useContext`

#### `createContext` + `TodoProvider`

File `frontend/src/context/TodoContext.tsx` mendefinisikan:

- **Nilai yang dishare:** `todos`, `categories`, `pagination`, `loading`, `filters`, dan semua fungsi CRUD/fetch.
- **Provider** membungkus children dan menyediakan value ke seluruh subtree.

```typescript
const TodoContext = createContext<TodoContextType | undefined>(undefined);

export const TodoProvider = ({ children }: { children: ReactNode }) => {
  // ... useState, useCallback, useEffect ...
  return (
    <TodoContext.Provider value={{ todos, categories, /* ... */ }}>
      {children}
    </TodoContext.Provider>
  );
};
```

#### Custom Hook `useTodo`

```typescript
export const useTodo = () => {
  const context = useContext(TodoContext);
  if (context === undefined) {
    throw new Error('useTodo must be used within a TodoProvider');
  }
  return context;
};
```

`useTodo` adalah wrapper di atas `useContext` — pola umum agar:
- Error jelas jika dipakai di luar Provider
- Import lebih bersih: `const { todos } = useTodo()` vs `useContext(TodoContext)`

#### Siapa yang Memakai Context?

| Komponen | Data/fungsi dari context |
|----------|--------------------------|
| `TodoApp` | `todos`, `categories`, `pagination`, `filters`, CRUD todo |
| `CategoryModal` | `categories`, `createCategory`, `updateCategory`, `deleteCategory` |
| `FloatingNav` | `categories`, `setFilters` |

---

### 2.5 Hook Lain yang Dipakai

| Hook / API | Lokasi | Kegunaan |
|------------|--------|----------|
| `theme.useToken()` | `PremiumCard`, `EyebrowTag` | Ambil design token Ant Design (warna, padding) |
| `Form.useForm()` | `CategoryModal`, drawer create/edit | Kontrol form Ant Design |
| Custom `useScrollReveal` | `TodoApp` | `useEffect` + `IntersectionObserver` untuk animasi `.reveal` |

---

## 3. Context API vs Props Drilling

### Apa itu Props Drilling?

Props drilling terjadi ketika data atau callback harus **dilewati** melalui banyak lapisan komponen perantara yang **tidak memakai** data tersebut — hanya meneruskan ke child.

```
App → Layout → Sidebar → TodoList → TodoItem   // todos dilewati 4 level
```

### Apa itu Context API?

Context menyediakan “saluran” data langsung dari Provider ke komponen mana pun di dalam tree, tanpa meneruskan props di setiap level.

```
TodoProvider ──────────────────────────────┐
    ├── TodoApp          (useTodo)         │
    ├── FloatingNav      (useTodo)         │  semua akses langsung
    └── CategoryModal    (useTodo)         │
```

---

### Kapan Pakai Context API?

Gunakan Context ketika data/fungsi dipakai oleh **banyak komponen di level berbeda** dalam tree yang sama.

**Dalam aplikasi ini, Context dipakai untuk:**

| Data / aksi | Alasan pakai Context |
|-------------|----------------------|
| `todos`, `categories` | Dibutuhkan di grid, filter bar, modal, nav |
| `filters`, `setFilters` | Filter bar, pagination, FloatingNav |
| `fetchTodos`, CRUD | Dipanggil dari banyak tempat setelah aksi user |
| `loading`, `pagination` | Grid + pagination UI |

Tanpa Context, `App` harus meneruskan ~15 props ke `TodoApp`, lalu ke `FloatingNav`, `CategoryModal`, dll.

---

### Kapan Pakai Props (Bukan Context)?

Gunakan props ketika data **spesifik untuk hubungan parent → child langsung**, atau state **lokal** satu cabang UI.

**Contoh props drilling yang *benar* di aplikasi ini:**

| Props | Dari | Ke | Alasan |
|-------|------|-----|--------|
| `onManageCategories` | `TodoApp` | `FloatingNav` | Callback tunggal: buka modal kategori |
| `open`, `onClose` | `TodoApp` | `CategoryModal` | Kontrol visibility modal |
| `todo`, `onSave`, `onClose` | `TodoApp` | `EditTodoDrawer` | Data edit satu todo — scope sempit |
| `children`, `style`, `className` | Parent | `PremiumCard` | Pola komposisi UI reusable |

`FloatingNav` menerima `onManageCategories` via props karena hanya perlu **satu callback** — tidak perlu seluruh state Context untuk itu. Sementara `categories` dan `setFilters` diambil dari Context karena dipakai di banyak tempat.

---

### Panduan Keputusan (Ringkas)

```
Apakah data dipakai oleh 3+ komponen di depth berbeda?
├── Ya  → Context (atau state management library)
└── Tidak
    ├── Hanya parent + 1 child → Props
    └── Hanya satu komponen → useState lokal
```

```
Apakah ini state UI sementara (modal terbuka, warna picker)?
├── Ya  → useState di komponen yang mengontrol UI
└── Tidak (data server / filter global) → Context
```

---

## 4. Struktur Komponen: Reusable vs Page-Level

### 4.1 Komponen Reusable (Design System)

Ada di `frontend/src/components/`. **Tidak** tahu tentang todo, API, atau business logic — hanya menerima props visual/interaksi.

| Komponen | Props utama | Dipakai untuk |
|----------|-------------|---------------|
| **`PremiumCard`** | `children`, `style`, `className` | Wrapper kartu glassmorphism (filter bar, grid todo) |
| **`PremiumButton`** | `children`, `onClick`, `icon`, `htmlType`, `style` | Tombol aksi utama (New Task, Save) |
| **`EyebrowTag`** | `children` | Label kecil uppercase (kategori, section tag) |

**Ciri reusable:**
- Tidak import `useTodo` atau `fetch`
- Props generik (`children`, styling)
- Bisa dipindah ke proyek lain tanpa ubah logic

---

### 4.2 Komponen Feature / Semi-Reusable

| Komponen | Lokasi | Ciri |
|----------|--------|------|
| **`FloatingNav`** | `components/FloatingNav.tsx` | UI navigasi reusable, tapi **tercoupling** dengan `useTodo()` untuk kategori & filter |

Bisa dianggap semi-reusable: visual nav bisa dipakai ulang, tetapi daftar kategori diambil dari Context aplikasi ini.

---

### 4.3 Komponen Page-Level / Feature-Specific

Didefinisikan **di dalam `App.tsx`** (belum diekstrak ke file terpisah). Mengikat logic bisnis, form, dan layout halaman.

| Komponen | Tanggung jawab | State / hooks |
|----------|----------------|---------------|
| **`TodoApp`** | Seluruh halaman: header, filter, bento grid, pagination, drawer create | `useTodo()`, `useState` drawer/modal, `useScrollReveal` |
| **`CategoryModal`** | CRUD kategori dalam modal | `useTodo()`, `useState` edit/color, `Form.useForm` |
| **`EditTodoDrawer`** | Edit satu todo | Props `todo`, `onSave`; `useEffect` sync form |
| **`PriorityDot`** | Indikator warna prioritas | Hanya props `priority` — micro presentational |

**Ciri page-level:**
- Menggunakan `useTodo()` atau banyak handler bisnis
- Mengetahui struktur data `Todo` / `Category`
- Tidak dimaksudkan dipakai di halaman lain tanpa refactor

---

### 4.4 Infrastruktur & Root

| Unit | Peran |
|------|-------|
| **`App` (default export)** | Boundary: `<TodoProvider><TodoApp /></TodoProvider>` |
| **`TodoProvider`** | Bukan UI — penyedia state global |
| **`main.tsx`** | Entry React + tema Ant Design |

---

### 4.5 Diagram: Alur Data per Jenis Komponen

```mermaid
flowchart TB
    subgraph infra [Infrastruktur]
        main[main.tsx]
        provider[TodoProvider]
    end

    subgraph page [Page-Level]
        todoApp[TodoApp]
        catModal[CategoryModal]
        editDrawer[EditTodoDrawer]
    end

    subgraph reusable [Reusable UI]
        card[PremiumCard]
        btn[PremiumButton]
        tag[EyebrowTag]
    end

    subgraph feature [Feature]
        nav[FloatingNav]
    end

    API[(Backend API)]

    main --> provider
    provider --> todoApp
    provider -.->|useTodo| nav
    provider -.->|useTodo| catModal
    provider -.->|useTodo| todoApp

    todoApp --> card
    todoApp --> btn
    todoApp --> tag
    todoApp --> nav
    todoApp --> catModal
    todoApp --> editDrawer

    provider -->|fetch CRUD| API
```

---

## 5. Pola Interaksi: Contoh Nyata

### Membuat Todo (Hooks + Context + Props)

1. User klik `PremiumButton` → `onClick` → `setCreateDrawerOpen(true)` **`useState` lokal**
2. Submit form → `onCreateFinish` → `createTodo()` dari **`useTodo()` / Context**
3. Context `POST /api/todos` → jika sukses `fetchTodos()` → **`useCallback` + `useEffect`**
4. `todos` di Context berubah → **`TodoApp` re-render** → grid `PremiumCard` menampilkan data baru

### Filter dari FloatingNav (Context + Props)

1. `FloatingNav` terima **`onManageCategories`** via **props** (buka modal)
2. Klik nama kategori → `setFilters({ category_id, page: 1 })` dari **Context**
3. `filters` berubah → `fetchTodos` di-recreate → **`useEffect`** fetch ulang
4. `TodoApp` otomatis menampilkan todo terfilter

---

## 6. Rekomendasi Refactor (Opsional)

README menyebut bahwa `App.tsx` masih besar (~490 baris). Jika aplikasi berkembang:

| Saat ini | Refactor yang masuk akal |
|----------|--------------------------|
| `CategoryModal` inline | `components/CategoryModal.tsx` |
| `EditTodoDrawer` inline | `components/EditTodoDrawer.tsx` |
| `TodoApp` inline | `pages/TodoPage.tsx` |
| `PriorityDot` inline | `components/PriorityDot.tsx` |

Context tetap di `context/TodoContext.tsx` — tidak perlu dipindah kecuali state membesar (pertimbangkan Zustand/React Query untuk cache server state).

---

## 7. Ringkasan

| Konsep | Implementasi di aplikasi ini |
|--------|------------------------------|
| **Component-based** | UI dipecah: design system (`components/`), page logic (`App.tsx`), state server (`TodoContext`) |
| **Hooks** | `useState` (UI lokal), `useEffect` (fetch, form sync, observer), `useCallback` (stabilkan fetch), `useContext` via `useTodo` |
| **Context API** | Satu `TodoProvider` untuk todos, categories, filters, pagination, semua API calls |
| **Props** | Callback & data scope sempit (buka modal, `todo` untuk edit drawer, styling reusable) |
| **Reusable** | `PremiumCard`, `PremiumButton`, `EyebrowTag` |
| **Page-level** | `TodoApp`, `CategoryModal`, `EditTodoDrawer` |
| **Context vs props** | Context untuk data global banyak konsumen; props untuk hubungan parent-child langsung & UI lokal |
