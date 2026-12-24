# 2-Minute Demo Video Script — ExpenseFlow Capstone

1. **0:00 – 0:20 (Intro)**: Introduce yourself (`Sarugesh P, BE.CSE`), Codomax Module 06 Capstone, and **ExpenseFlow** — a Smart Expense Tracker & Budget Manager built with Python, Flask, SQLite, and a responsive web dashboard.
2. **0:20 – 0:50 (Live Dashboard Tour)**: Show the KPI cards (Net Balance, Income, Expenses, Savings Rate), toggle Dark/Light mode, and explain the SVG donut chart & 6-month cashflow bar chart.
3. **0:50 – 1:25 (Core Workflows)**:
   - Click **+ Add Transaction**, add a new expense (e.g., *Coffee & Snacks*, ₹450, *Food & Dining*).
   - Filter by month/category and search by title.
   - Open **Set Limit**, adjust a category budget lower than current spend to demonstrate the live **OVER** alert badge.
   - Click **Export CSV** to download the filtered report.
4. **1:25 – 1:50 (Code & Architecture)**: Briefly scroll through `app/services.py`, `app/logger.py`, `app/database.py`, `docs/ARCHITECTURE.md`, and run `pytest -v` in the terminal to show all tests passing.
5. **1:50 – 2:00 (Wrap-up)**: Highlight the GitHub repository link and the live deployed website URL.
