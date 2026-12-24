"""Automated tests for ExpenseFlow Capstone backend API."""

from pathlib import Path

from app import create_app


def _make_client(tmp_path: Path):
    flask_app = create_app(
        db_path=tmp_path / "test_expenseflow.db",
        log_path=tmp_path / "test.log",
        seed_demo=False,
    )
    return flask_app.test_client()


def test_health_and_empty_summary(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    assert client.get("/api/health").status_code == 200
    summary = client.get("/api/summary").get_json()
    assert summary["total_income"] == 0
    assert summary["total_expense"] == 0
    assert summary["net_balance"] == 0


def test_transaction_crud_budget_and_csv_export(tmp_path: Path) -> None:
    client = _make_client(tmp_path)

    inc = client.post(
        "/api/transactions",
        json={
            "title": "Internship Stipend",
            "amount": 20000,
            "tx_type": "income",
            "category": "Stipend",
            "tx_date": "2026-12-01",
            "notes": "December",
        },
    )
    assert inc.status_code == 201

    exp = client.post(
        "/api/transactions",
        json={
            "title": "Team Lunch",
            "amount": 1800,
            "tx_type": "expense",
            "category": "Food & Dining",
            "tx_date": "2026-12-04",
        },
    )
    assert exp.status_code == 201
    exp_id = exp.get_json()["id"]

    # Budget alert
    b = client.post("/api/budgets", json={"category": "Food & Dining", "monthly_limit": 1500})
    assert b.status_code == 200

    summary = client.get("/api/summary?month=2026-12").get_json()
    assert summary["total_income"] == 20000
    assert summary["total_expense"] == 1800
    assert summary["net_balance"] == 18200
    assert summary["budgets"][0]["exceeded"] is True

    # Update
    upd = client.put(
        f"/api/transactions/{exp_id}",
        json={
            "title": "Team Lunch (Split)",
            "amount": 900,
            "tx_type": "expense",
            "category": "Food & Dining",
            "tx_date": "2026-12-04",
        },
    )
    assert upd.status_code == 200
    assert upd.get_json()["amount"] == 900

    # CSV export
    csv_resp = client.get("/api/export/csv?month=2026-12")
    assert csv_resp.status_code == 200
    assert "Team Lunch (Split)" in csv_resp.get_data(as_text=True)

    # Delete
    assert client.delete(f"/api/transactions/{exp_id}").status_code == 204
    assert client.delete(f"/api/transactions/{exp_id}").status_code == 404


def test_validation_errors(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    bad = client.post(
        "/api/transactions",
        json={"title": "x", "amount": -10, "tx_type": "invalid", "category": "Other", "tx_date": "bad"},
    )
    assert bad.status_code == 400
