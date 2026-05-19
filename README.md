# Industrix Full Stack Todo Application

> **Language:** English (this document) | [Indonesia](README.id.md)

A premium, full-stack Todo List Application built for the Industrix Full Stack Engineer Intern Coding Challenge.

## Features Implemented

- **Premium UI/UX**: React + Vite + TypeScript + Ant Design v5, featuring a "Cockpit-style" Asymmetrical Bento Grid layout with glassmorphism and scroll-reveal animations.
- **Full CRUD for Todos**: Create, read, update (via Edit drawer), and delete (with confirmation dialog) todo items.
- **Full CRUD for Categories**: Create, edit, and delete categories via the dedicated "Categories" modal, accessible from the nav and the control bar.
- **REST API**: Node.js + Express + TypeScript + Sequelize (ORM) backend.
- **PostgreSQL Database**: Dockerized via `docker-compose.yml` for easy local setup.
- **Advanced Filtering**: Filter todos by **Category**, **Priority** (high/medium/low), and **Completion Status** (active/completed).
- **Search**: Search todos by title in real-time.
- **Pagination**: Paginated todo list (10 per page) with total count display.
- **React Context API**: Centralized state management (`TodoContext`) for todos, categories, filters, and pagination.
- **Backend Unit Tests**: Comprehensive Jest + Supertest test suite (17 tests) covering full CRUD, validation, search, pagination, and edge cases.
- **Docker**: `docker-compose.yml` for the PostgreSQL database.
- **TypeScript**: Used throughout both frontend (strict mode) and backend.
- **Database Migrations**: SQL migration files (`up` and `down`) in `backend/migrations/`.
- **Seed Data**: Sample categories and todos in `backend/seeders/`.

---

## Setup & Installation Instructions

Follow these steps to run the app locally. Written for a new team member with no prior context.

### Prerequisites

- **Node.js** v18 or higher ([nodejs.org](https://nodejs.org))
- **npm** (comes with Node.js)
- **Docker Desktop** ([docker.com](https://www.docker.com/products/docker-desktop)) — for the PostgreSQL database

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd codingchallenge
```

### 2. Database Setup (Docker)

Start the PostgreSQL database container:

```bash
docker-compose up -d
```

This starts a PostgreSQL 15 instance on port `5432` with:
- **Database**: `industrix_todo`
- **User**: `industrix_user`
- **Password**: `industrix_password`

Verify it's running:

```bash
docker ps
```

You should see `industrix-db` in the list.

### 3. Backend Setup

```bash
cd backend
npm install
npm run dev
```

The backend server starts on **http://localhost:3000**.

> **Note**: In development mode (`NODE_ENV=development`), the app auto-connects to the PostgreSQL Docker container and syncs the Sequelize models automatically. No manual migration execution is required for local dev.
>
> The raw SQL migrations in `migrations/001_create_schema.up.sql` / `.down.sql` document the exact schema and can be run manually via `psql` or any SQL client against the Docker Postgres instance.

### 4. (Optional) Load Seed Data

To populate the database with sample categories and todos:

```bash
cd backend
npx sequelize-cli db:seed:all
```

### 5. Frontend Setup

Open a **new terminal** and run:

```bash
cd frontend
npm install
npm run dev
```

The frontend starts on **http://localhost:5173**. Open this in your browser.

---

## Running Tests

```bash
cd backend
npm test
```

The test suite uses an in-memory **SQLite** database (via `NODE_ENV=test`) so no Docker is needed to run tests. Tests run in isolation and reset the database between runs.

---

## API Documentation

**Base URL**: `http://localhost:3000/api`

### Todos

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/todos` | List todos with pagination & filters |
| `POST` | `/todos` | Create a new todo |
| `GET` | `/todos/:id` | Get a specific todo |
| `PUT` | `/todos/:id` | Update a todo |
| `DELETE` | `/todos/:id` | Delete a todo |
| `PATCH` | `/todos/:id/complete` | Toggle completion status |

**Query params for `GET /todos`**:
- `page` (default: 1)
- `limit` (default: 10)
- `search` — filter by title substring
- `category_id` — filter by category
- `priority` — `high` | `medium` | `low`
- `completed` — `true` | `false`

**Todo Request Body**:
```json
{
  "title": "Complete the challenge",
  "description": "Optional description",
  "category_id": 1,
  "priority": "high",
  "due_date": "2024-08-03T23:59:59Z"
}
```

**Todo Response**:
```json
{
  "data": [{
    "id": 1,
    "title": "Complete the challenge",
    "description": "Build a full-stack todo app",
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

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/categories` | List all categories |
| `POST` | `/categories` | Create a new category |
| `PUT` | `/categories/:id` | Update a category |
| `DELETE` | `/categories/:id` | Delete a category |

**Category Request Body**:
```json
{
  "name": "Work",
  "color": "#6366f1"
}
```

---

## Required Technical Questions

### Database Design Questions

**1. What database tables did you create and why?**

I created two tables: `categories` and `todos`.

- `categories`: Stores task categories (`id`, `name`, `color`, `created_at`, `updated_at`). Allows users to create custom groupings (e.g., Work, Personal, Shopping).
- `todos`: Stores the core task data (`id`, `title`, `description`, `completed`, `priority`, `due_date`, `category_id`, `created_at`, `updated_at`).
- **Relationships**: A One-to-Many relationship — one category can have many todos. `category_id` in `todos` is a foreign key referencing `categories.id` with `ON DELETE SET NULL` (deleting a category does not delete its todos, just unlinks them).
- **Structure rationale**: This normalized design avoids data duplication and allows categories to be managed independently.

**2. How did you handle pagination and filtering in the database?**

- **Queries**: I used Sequelize's `findAndCountAll`. Filters are built dynamically — `search` uses `Op.like` (`%value%`), while `priority`, `category_id`, and `completed` use exact equality matches.
- **Pagination**: I used `limit` (items per page) and `offset` (`(page - 1) * limit`) at the database level, so only the requested data subset is fetched — efficient for large datasets.
- **Indexes**: The foreign key on `category_id` is automatically indexed by PostgreSQL. `priority` and `completed` would benefit from additional indexes in production, as they are the most common filter columns.

---

### Technical Decision Questions

**1. How did you implement responsive design?**

- **Breakpoints**: The primary breakpoint is `< 768px` (tablet/mobile), using Ant Design's responsive grid and custom CSS media queries.
- **Adaptation**: On desktop, the Bento grid uses a 12-column layout with asymmetric card spans (8-col hero card, 4-col secondary cards). Below `768px`, a CSS media query overrides `grid-column` to `span 12 !important`, collapsing everything to a single vertical stack. The "New Task" Drawer and "Categories" Modal both work well on mobile with responsive form layouts.
- **Ant Design components**: `Row`/`Col` for the outer layout, `Space` with `wrap` prop for the filter bar, and `Drawer` for mobile-friendly form entry.

**2. How did you structure your React components?**

- **Hierarchy**:
  - `main.tsx`: Wraps the app with `ConfigProvider` (theme) and `AntdApp`.
  - `App.tsx`: Root component — hosts `TodoProvider`, `FloatingNav`, filter controls, the Bento Grid, and all drawers/modals.
  - `components/`: Reusable design-system components: `PremiumCard`, `PremiumButton`, `EyebrowTag`, `FloatingNav`.
  - `context/TodoContext.tsx`: All server state — todos, categories, filters, pagination, and all API calls.
- **State Management**: React Context API (`TodoProvider`) wraps the entire app. `useCallback` + `useEffect` dependencies ensure `fetchTodos` re-runs whenever `filters` change, avoiding redundant re-renders.
- **Filtering/Pagination State**: The `filters` object (`page`, `search`, `category_id`, `priority`, `completed`) is stored in Context. Any filter change updates the Context, triggers `fetchTodos`, and builds the URL query string dynamically.

**3. What backend architecture did you choose and why?**

- **Stack**: Node.js + Express + TypeScript. Chosen for its rapid development cycle, first-class TypeScript support, and the ability to share types in a JS/TS monorepo.
- **Code Structure**:
  - `routes/index.ts`: Maps HTTP methods/endpoints to controller functions.
  - `controllers/todoController.ts` & `categoryController.ts`: Business logic — extract request data, call Sequelize models, return JSON responses.
  - `models/Todo.ts` & `Category.ts`: Sequelize model definitions with associations.
  - `config/database.ts`: Database connection using `config.json` (supports dev/test/production environments).
- **Error Handling**: Every controller uses `try/catch`. On failure, a structured `{ error: "..." }` JSON and appropriate HTTP status code (400/404/500) is returned.

**4. How did you handle data validation?**

- **Where**: Frontend (Ant Design Form rules) + backend (controller checks).
- **Rules**: `title` is required for todos; `name` is required for categories. Backend returns `400 Bad Request` if these are missing.
- **Why**: Frontend validation provides instant UX feedback without a network round-trip. Backend validation is the authoritative layer — prevents invalid data from being persisted even via direct API calls.

---

### Testing & Quality Questions

**1. What did you choose to unit test and why?**

- I used **Jest** + **Supertest** for integration/unit tests against the API routes.
- **Coverage**: Full CRUD for both Todos and Categories (17 tests total), including:
  - Validation edge cases (missing required fields → 400)
  - Not-found cases (invalid IDs → 404)
  - Pagination metadata verification
  - Search filtering correctness
  - Completion toggle idempotency (toggle on → off → on)
  - Completion status filter (`?completed=true`)
- **Structure**: Grouped by feature using `describe` blocks. Uses an in-memory **SQLite** database (`NODE_ENV=test`) so tests are fast, isolated, and don't touch the Postgres dev database.

**2. If you had more time, what would you improve or add?**

- **Technical Debt**: Replace manual `if (!title)` validation with **Zod** for runtime schema validation on the backend. Add React Testing Library tests for the frontend components.
- **Features**: Drag-and-drop reordering (React DnD), due-date notifications, an analytics card showing completion rate over time, and bulk operations (delete all completed).
- **Refactor**: Split `App.tsx` into smaller page-level components (`TodoGrid`, `TodoHeader`, `FilterBar`) to keep the main file under 100 lines.
