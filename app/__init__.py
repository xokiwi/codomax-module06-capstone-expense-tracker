"""Flask application factory and REST API endpoints for ExpenseFlow."""

from __future__ import annotations

from pathlib import Path

from flask import Flask, Response, jsonify, request, send_from_directory

from .config import BASE_DIR, DB_PATH, LOG_PATH, SECRET_KEY
from .database import init_db
from .exceptions import ExpenseFlowError
from .logger import configure_logger
from .services import ExpenseService


def create_app(
    db_path: Path = DB_PATH,
    log_path: Path = LOG_PATH,
    seed_demo: bool = True,
) -> Flask:
    docs_dir = BASE_DIR / "docs"
    app = Flask(__name__, static_folder=str(docs_dir), static_url_path="")
    app.config["SECRET_KEY"] = SECRET_KEY

    logger = configure_logger(log_path)
    init_db(db_path, seed_demo=seed_demo)
    service = ExpenseService(db_path)

    @app.errorhandler(ExpenseFlowError)
    def handle_domain_error(exc: ExpenseFlowError):
        logger.warning("Domain error [%s]: %s", exc.status_code, exc.message)
        return jsonify({"error": exc.message}), exc.status_code

    @app.errorhandler(404)
    def handle_not_found(_exc):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(Exception)
    def handle_unexpected(exc: Exception):
        logger.exception("Unhandled error: %s", exc)
        return jsonify({"error": "Internal server error."}), 500

    # ---- Serve live web UI ----
    @app.get("/")
    def index():
        return send_from_directory(docs_dir, "index.html")

    # ---- REST API ----
    @app.get("/api/health")
    def health():
        return jsonify({"service": "ExpenseFlow", "status": "ok"})

    @app.get("/api/transactions")
    def list_transactions():
        txs = service.list_transactions(
            tx_type=request.args.get("type"),
            category=request.args.get("category"),
            month=request.args.get("month"),
            search=request.args.get("search"),
        )
        return jsonify({"count": len(txs), "items": txs})

    @app.post("/api/transactions")
    def create_transaction():
        payload = request.get_json(silent=True) or {}
        created = service.create_transaction(payload)
        logger.info("Created %s transaction #%s (₹%.2f)", created["tx_type"], created["id"], created["amount"])
        return jsonify(created), 201

    @app.put("/api/transactions/<int:tx_id>")
    def update_transaction(tx_id: int):
        payload = request.get_json(silent=True) or {}
        updated = service.update_transaction(tx_id, payload)
        logger.info("Updated transaction #%s", tx_id)
        return jsonify(updated)

    @app.delete("/api/transactions/<int:tx_id>")
    def delete_transaction(tx_id: int):
        service.delete_transaction(tx_id)
        logger.info("Deleted transaction #%s", tx_id)
        return "", 204

    @app.get("/api/summary")
    def summary():
        return jsonify(service.get_summary(month=request.args.get("month")))

    @app.post("/api/budgets")
    def upsert_budget():
        payload = request.get_json(silent=True) or {}
        saved = service.upsert_budget(payload.get("category", ""), payload.get("monthly_limit", 0))
        logger.info("Set budget for %s to ₹%.2f", saved["category"], saved["monthly_limit"])
        return jsonify(saved)

    @app.get("/api/export/csv")
    def export_csv():
        csv_text = service.export_csv(month=request.args.get("month"))
        return Response(
            csv_text,
            mimetype="text/csv",
            headers={"Content-Disposition": "attachment; filename=expenseflow_export.csv"},
        )

    return app
