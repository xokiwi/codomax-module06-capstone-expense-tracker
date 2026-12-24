# Module 06 — ExpenseFlow (Python Capstone Project)

A portfolio-ready **Smart Expense Tracker & Budget Manager** built with **Python, Flask, SQLite, HTML/CSS, and Vanilla JS** for **Codomax Digital Internship — Module 06 (Capstone Project)**.

## Features

- **Full CRUD & Filtering**: Add, edit, delete, search, and filter income & expense transactions by month, type, and category.
- **Monthly Budgets & Alerts**: Set category limits with live utilization meters and automatic **OVER** budget badges.
- **Interactive Charts**: SVG category spending donut chart and 6-month income vs. expense cashflow bar chart.
- **Dark & Light Themes**: Persistent theme toggle with responsive desktop/mobile layout.
- **One-Click CSV Export**: Export filtered transactions directly to CSV.
- **Clean Architecture & Logging**: Modular Python backend (`app/config.py`, `database.py`, `exceptions.py`, `logger.py`, `services.py`), structured rotating file logs, and parameterized SQLite queries.
- **Dual Live Deployment**: Works both as a full Flask + SQLite web app **and** as a zero-backend live website hosted directly on **GitHub Pages** (`/docs`).

## Project Structure

```text
codomax-module06-capstone-expense-tracker/
├── app/
│   ├── __init__.py       # Flask app factory & REST API routes
│   ├── config.py         # Paths, defaults & categories
│   ├── database.py       # SQLite schema & demo data seeding
│   ├── exceptions.py     # Custom domain exceptions
│   ├── logger.py         # Rotating file + console logger
│   └── services.py       # Business logic, budgets & CSV export
├── docs/                 # GitHub Pages live website + architecture doc
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── ARCHITECTURE.md
├── tests/
│   └── test_capstone.py  # Automated pytest API suite
├── Dockerfile
├── Procfile
├── render.yaml
├── run.py
├── requirements.txt
├── DEMO_VIDEO_SCRIPT.md
├── LINKEDIN_POST.md
└── README.md
```

## Live Website

https://xokiwi.github.io/codomax-module06-capstone-expense-tracker/

## Quick Start (Full Backend)

```bash
pip install -r requirements.txt
python run.py
# Open http://127.0.0.1:5000

# Run tests
pytest -v
```

## Architecture & Schema

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the Mermaid architecture diagram and SQLite ER schema.

## Author

**Sarugesh P** (BE.CSE) — Codomax Digital Python Internship
