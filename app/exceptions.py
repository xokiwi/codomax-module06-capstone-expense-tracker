"""Custom exception hierarchy for ExpenseFlow."""


class ExpenseFlowError(Exception):
    """Base application exception carrying an HTTP status code."""

    status_code = 400

    def __init__(self, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.message = message
        if status_code is not None:
            self.status_code = status_code


class ValidationError(ExpenseFlowError):
    status_code = 400


class NotFoundError(ExpenseFlowError):
    status_code = 404
