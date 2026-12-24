"""SQLite schema setup and connection lifecycle helper."""

from __future__ import annotations

from contextlib import closing, contextmanager
from pathlib import Path
import sqlite3
from typing import Iterator

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    amount REAL NOT NULL CHECK (amount > 0),
    tx_type TEXT NOT NULL CHECK (tx_type IN ('income', 'expense')),
    category TEXT NOT NULL,
    tx_date TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS budgets (
    category TEXT PRIMARY KEY,
    monthly_limit REAL NOT NULL CHECK (monthly_limit > 0),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(tx_date);
CREATE INDEX IF NOT EXISTS idx_tx_type_category ON transactions(tx_type, category);
"""


def init_db(db_path: Path, seed_demo: bool = False) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(db_path)) as conn:
        with conn:
            conn.executescript(SCHEMA_SQL)
            if seed_demo:
                count = conn.execute("SELECT COUNT(*) FROM transactions").fetchone()[0]
                if count == 0:
                    seed_transactions = [
                        ("Codomax Internship Stipend", 18000, "income", "Stipend", "2026-12-01", "Monthly stipend"),
                        ("Freelance Python Script", 6500, "income", "Freelance", "2026-12-05", "Automation client"),
                        ("Hostel & Utilities", 6800, "expense", "Housing & Bills", "2026-12-02", "Monthly rent + power"),
                        ("Online Course & Books", 1850, "expense", "Education", "2026-12-07", "Cloud & System Design"),
                        ("Groceries & Meals", 3400, "expense", "Food & Dining", "2026-12-10", "Weekly meals"),
                        ("Metro & Cab Commute", 1250, "expense", "Transport", "2026-12-14", "College & meetups"),
                        ("Gym & Vitamins", 1100, "expense", "Health", "2026-12-16", "Fitness"),
                        ("Movie & Streaming", 649, "expense", "Entertainment", "2026-12-19", "Weekend break"),
                        ("Mechanical Keycaps", 1999, "expense", "Shopping", "2026-12-22", "Desk upgrade"),
                    ]
                    conn.executemany(
                        "INSERT INTO transactions (title, amount, tx_type, category, tx_date, notes) VALUES (?, ?, ?, ?, ?, ?)",
                        seed_transactions,
                    )
                b_count = conn.execute("SELECT COUNT(*) FROM budgets").fetchone()[0]
                if b_count == 0:
                    seed_budgets = [
                        ("Food & Dining", 4500),
                        ("Housing & Bills", 7500),
                        ("Transport", 2000),
                        ("Education", 3000),
                        ("Shopping", 2000),
                        ("Health", 1500),
                        ("Entertainment", 1000),
                    ]
                    conn.executemany(
                        "INSERT INTO budgets (category, monthly_limit) VALUES (?, ?)",
                        seed_budgets,
                    )


@contextmanager
def get_connection(db_path: Path) -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
