"""Business logic and data access services for transactions, budgets, and analytics."""

from __future__ import annotations

import csv
from datetime import date
import io
from pathlib import Path
from typing import Any

from .database import get_connection
from .exceptions import NotFoundError, ValidationError


def _validate_transaction(payload: dict[str, Any]) -> dict[str, Any]:
    title = str(payload.get("title", "")).strip()
    if len(title) < 2 or len(title) > 120:
        raise ValidationError("Title must be between 2 and 120 characters.")

    try:
        amount = round(float(payload.get("amount", 0)), 2)
    except (TypeError, ValueError):
        raise ValidationError("Amount must be a valid number.")
    if amount <= 0:
        raise ValidationError("Amount must be greater than zero.")

    tx_type = str(payload.get("tx_type", "")).strip().lower()
    if tx_type not in ("income", "expense"):
        raise ValidationError("tx_type must be either 'income' or 'expense'.")

    category = str(payload.get("category", "")).strip()
    if not category:
        raise ValidationError("Category is required.")

    tx_date = str(payload.get("tx_date", "")).strip()
    try:
        date.fromisoformat(tx_date)
    except ValueError:
        raise ValidationError("tx_date must follow YYYY-MM-DD format.")

    notes = str(payload.get("notes", "")).strip()[:500]
    return {
        "title": title,
        "amount": amount,
        "tx_type": tx_type,
        "category": category,
        "tx_date": tx_date,
        "notes": notes,
    }


class ExpenseService:
    """Encapsulates all persistence, validation, budgeting, and reporting operations."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path

    def list_transactions(
        self,
        tx_type: str | None = None,
        category: str | None = None,
        month: str | None = None,
        search: str | None = None,
    ) -> list[dict[str, Any]]:
        clauses: list[str] = []
        params: list[Any] = []
        if tx_type in ("income", "expense"):
            clauses.append("tx_type = ?")
            params.append(tx_type)
        if category:
            clauses.append("category = ?")
            params.append(category)
        if month:
            clauses.append("substr(tx_date, 1, 7) = ?")
            params.append(month)
        if search:
            clauses.append("(title LIKE ? OR notes LIKE ? OR category LIKE ?)")
            pat = f"%{search.strip()}%"
            params.extend([pat, pat, pat])

        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        with get_connection(self.db_path) as conn:
            rows = conn.execute(
                f"SELECT * FROM transactions {where} ORDER BY tx_date DESC, id DESC",
                params,
            ).fetchall()
        return [dict(r) for r in rows]

    def create_transaction(self, payload: dict[str, Any]) -> dict[str, Any]:
        clean = _validate_transaction(payload)
        with get_connection(self.db_path) as conn:
            cur = conn.execute(
                """
                INSERT INTO transactions (title, amount, tx_type, category, tx_date, notes)
                VALUES (:title, :amount, :tx_type, :category, :tx_date, :notes)
                """,
                clean,
            )
            row = conn.execute("SELECT * FROM transactions WHERE id = ?", (cur.lastrowid,)).fetchone()
        return dict(row)

    def update_transaction(self, tx_id: int, payload: dict[str, Any]) -> dict[str, Any]:
        clean = _validate_transaction(payload)
        clean["id"] = tx_id
        with get_connection(self.db_path) as conn:
            cur = conn.execute(
                """
                UPDATE transactions
                SET title=:title, amount=:amount, tx_type=:tx_type,
                    category=:category, tx_date=:tx_date, notes=:notes
                WHERE id=:id
                """,
                clean,
            )
            if cur.rowcount == 0:
                raise NotFoundError(f"Transaction {tx_id} not found.")
            row = conn.execute("SELECT * FROM transactions WHERE id = ?", (tx_id,)).fetchone()
        return dict(row)

    def delete_transaction(self, tx_id: int) -> None:
        with get_connection(self.db_path) as conn:
            cur = conn.execute("DELETE FROM transactions WHERE id = ?", (tx_id,))
            if cur.rowcount == 0:
                raise NotFoundError(f"Transaction {tx_id} not found.")

    def upsert_budget(self, category: str, monthly_limit: float) -> dict[str, Any]:
        cat = str(category).strip()
        if not cat:
            raise ValidationError("Category name is required.")
        try:
            limit = round(float(monthly_limit), 2)
        except (TypeError, ValueError):
            raise ValidationError("monthly_limit must be a valid number.")
        if limit <= 0:
            raise ValidationError("monthly_limit must be greater than zero.")
        with get_connection(self.db_path) as conn:
            conn.execute(
                """
                INSERT INTO budgets (category, monthly_limit, updated_at)
                VALUES (?, ?, datetime('now'))
                ON CONFLICT(category) DO UPDATE SET
                    monthly_limit = excluded.monthly_limit,
                    updated_at = datetime('now')
                """,
                (cat, limit),
            )
            row = conn.execute("SELECT * FROM budgets WHERE category = ?", (cat,)).fetchone()
        return dict(row)

    def get_summary(self, month: str | None = None) -> dict[str, Any]:
        txs = self.list_transactions(month=month)
        total_income = round(sum(t["amount"] for t in txs if t["tx_type"] == "income"), 2)
        total_expense = round(sum(t["amount"] for t in txs if t["tx_type"] == "expense"), 2)
        balance = round(total_income - total_expense, 2)
        savings_rate = round(((total_income - total_expense) / total_income) * 100, 1) if total_income > 0 else 0.0

        by_category: dict[str, float] = {}
        for tx in txs:
            if tx["tx_type"] == "expense":
                by_category[tx["category"]] = round(by_category.get(tx["category"], 0.0) + tx["amount"], 2)

        with get_connection(self.db_path) as conn:
            budget_rows = conn.execute("SELECT category, monthly_limit FROM budgets").fetchall()

        budget_alerts = []
        for b in budget_rows:
            cat = b["category"]
            limit = float(b["monthly_limit"])
            spent = by_category.get(cat, 0.0)
            pct = round((spent / limit) * 100, 1) if limit > 0 else 0.0
            budget_alerts.append(
                {
                    "category": cat,
                    "monthly_limit": limit,
                    "spent": spent,
                    "utilization_pct": pct,
                    "exceeded": spent > limit,
                }
            )
        budget_alerts.sort(key=lambda x: x["utilization_pct"], reverse=True)

        return {
            "total_income": total_income,
            "total_expense": total_expense,
            "net_balance": balance,
            "savings_rate_pct": savings_rate,
            "transaction_count": len(txs),
            "expenses_by_category": by_category,
            "budgets": budget_alerts,
        }

    def export_csv(self, month: str | None = None) -> str:
        txs = self.list_transactions(month=month)
        buf = io.StringIO()
        writer = csv.DictWriter(
            buf,
            fieldnames=["id", "tx_date", "title", "tx_type", "category", "amount", "notes"],
        )
        writer.writeheader()
        for row in txs:
            writer.writerow({k: row[k] for k in writer.fieldnames})
        return buf.getvalue()
