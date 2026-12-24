"""Application configuration for ExpenseFlow Capstone."""

from pathlib import Path
import os

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
LOGS_DIR = BASE_DIR / "logs"

DATA_DIR.mkdir(parents=True, exist_ok=True)
LOGS_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = Path(os.getenv("EXPENSEFLOW_DB_PATH", str(DATA_DIR / "expenseflow.db")))
LOG_PATH = Path(os.getenv("EXPENSEFLOW_LOG_PATH", str(LOGS_DIR / "expenseflow.log")))
DEFAULT_MONTHLY_BUDGET = float(os.getenv("EXPENSEFLOW_DEFAULT_BUDGET", "25000"))
SECRET_KEY = os.getenv("EXPENSEFLOW_SECRET_KEY", "expenseflow-capstone-dev-key")

EXPENSE_CATEGORIES = [
    "Food & Dining",
    "Transport",
    "Education",
    "Housing & Bills",
    "Shopping",
    "Health",
    "Entertainment",
    "Other",
]

INCOME_CATEGORIES = [
    "Stipend",
    "Salary",
    "Freelance",
    "Scholarship",
    "Investments",
    "Other",
]
