# Architecture & Database Schema — ExpenseFlow Capstone

## System Architecture

```mermaid
flowchart LR
    UI["Responsive Web UI (docs/index.html)"] -->|REST JSON| API["Flask API Factory (app/__init__.py)"]
    UI -.->|Offline / GitHub Pages| LS["Browser localStorage"]
    API --> SVC["ExpenseService (app/services.py)"]
    API --> LOG["Rotating Logger (app/logger.py)"]
    API --> ERR["Domain Exceptions (app/exceptions.py)"]
    SVC --> DB[("SQLite Database (expenseflow.db)")]
```

## Database ER Diagram

```mermaid
erDiagram
    TRANSACTIONS {
        int id PK
        string title
        float amount
        string tx_type "income | expense"
        string category
        string tx_date "YYYY-MM-DD"
        string notes
        string created_at
    }
    BUDGETS {
        string category PK
        float monthly_limit
        string updated_at
    }
```

## Dual Deployment Strategy

1. **GitHub Pages (Instant Free Live Website)**: Enable Pages on branch `main`, folder `/docs`. The frontend automatically detects no Flask backend and runs seamlessly using `localStorage` with realistic demo data.
2. **Full Python Backend (Render / Railway / Docker)**: Deploy `run:app` using the included `Dockerfile`, `Procfile`, or `render.yaml`. The frontend automatically detects `/api/health` and switches to live SQLite persistence.
