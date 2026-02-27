import sys
import traceback
from typing import Optional, Any, Dict

class BaseCustomException(Exception):
    """
    Base custom exception class for the application.
    
    Features:
    - Captures file name and line number from traceback
    - Supports wrapping original exceptions
    - Extracts full traceback string
    - Accepts optional context dictionary
    - Formats error message in a compact, logger-friendly format
    - Includes proper __str__ and __repr__ methods
    """
    
    def __init__(
        self, 
        message: str, 
        original_exception: Optional[Exception] = None, 
        context: Optional[Dict[str, Any]] = None
    ):
        super().__init__(message)
        self.message = message
        self.original_exception = original_exception
        self.context = context or {}
        
        # Extract traceback information
        self.full_traceback = ""
        self.file_name = "unknown"
        self.line_number = "unknown"

        # Try to extract info from the current exception being handled, if any
        exc_type, exc_value, exc_traceback = sys.exc_info()
        
        # If an original exception is provided, try to get its traceback.
        # Python 3 attaches __traceback__ to exceptions.
        tb_to_use = exc_traceback
        if original_exception and original_exception.__traceback__:
           tb_to_use = original_exception.__traceback__

        if tb_to_use:
            # Extract formatted traceback string
            self.full_traceback = "".join(traceback.format_exception(
                type(original_exception) if original_exception else exc_type,
                original_exception if original_exception else exc_value,
                tb_to_use
            ))
            
            # Extract file and line from the deepest frame
            extracted_list = traceback.extract_tb(tb_to_use)
            if extracted_list:
                last_call = extracted_list[-1]
                self.file_name = last_call.filename
                self.line_number = last_call.lineno
        else:
            # If no active exception/traceback, capture the caller's stack frame
            try:
                # Capture the stack, excluding this __init__ method [-2]
                caller_frame = traceback.extract_stack()[-2]
                self.file_name = caller_frame.filename
                self.line_number = caller_frame.lineno
                self.full_traceback = "".join(traceback.format_stack()[:-1])
            except Exception:
                pass

    def __str__(self) -> str:
        """Compact, logger-friendly format."""
        parts = [f"[{self.__class__.__name__}] {self.message}"]
        
        if self.file_name != "unknown":
            parts.append(f"Location: {self.file_name}:{self.line_number}")
            
        if self.original_exception:
            parts.append(f"Caused by: {type(self.original_exception).__name__}('{self.original_exception}')")
            
        if self.context:
            # Format context cleanly
            ctx_str = ", ".join(f"{k}={v}" for k, v in self.context.items())
            parts.append(f"Context: {{{ctx_str}}}")
            
        return " | ".join(parts)

    def __repr__(self) -> str:
        return (
            f"<{self.__class__.__name__}("
            f"message={repr(self.message)}, "
            f"file={repr(self.file_name)}, "
            f"line={self.line_number}, "
            f"context={repr(self.context)}, "
            f"original_exception={repr(self.original_exception)})>"
        )

# Concrete Exceptions
class DatabaseError(BaseCustomException):
    """Raised for MongoDB operations, lookup failures, or connection issues."""
    pass

class AuthError(BaseCustomException):
    """Raised for login/registration issues, invalid tokens, or unauthorized access."""
    pass

class AIServiceError(BaseCustomException):
    """Raised for failures in PDF extraction, parsing, or external AI API calls."""
    pass

class GeneratorError(BaseCustomException):
    """Raised when the constraint solver fails to generate a timetable or errors out."""
    pass
