import os
import structlog
import logging
from datetime import datetime
import pytz
import sys

# Directory for logs
LOG_DIR = os.path.join(os.path.dirname(__file__), 'log')
os.makedirs(LOG_DIR, exist_ok=True)
LOG_FILE = os.path.join(LOG_DIR, 'app.log')

# Setup India Standard Time
IST = pytz.timezone('Asia/Kolkata')

def add_ist_timestamp(logger, log_method, event_dict):
    """Add IST timestamp to the event dict."""
    now_ist = datetime.now(IST)
    event_dict['timestamp'] = now_ist.strftime("%Y-%m-%d %H:%M:%S IST")
    return event_dict

def setup_logger():
    # Force remove all existing handlers globally
    for handler in logging.root.handlers[:]:
        logging.root.removeHandler(handler)

    # Uvicorn and FastAPI create their own loggers that we need to override
    LOGGERS_TO_OVERRIDE = ["uvicorn", "uvicorn.error", "uvicorn.access", "fastapi"]
    for logger_name in LOGGERS_TO_OVERRIDE:
        logging_logger = logging.getLogger(logger_name)
        logging_logger.handlers = []
        logging_logger.propagate = False

    # Define shared processors for both console and file
    shared_processors = [
        structlog.stdlib.add_log_level,
        structlog.stdlib.add_logger_name,
        add_ist_timestamp,
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
    ]

    # Configure structlog to use stdlib
    structlog.configure(
        processors=shared_processors + [
            structlog.stdlib.ProcessorFormatter.wrap_for_formatter,
        ],
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )

    # Console Handler (Colors, readable)
    console_formatter = structlog.stdlib.ProcessorFormatter(
        foreign_pre_chain=shared_processors,
        processors=[
            structlog.stdlib.ProcessorFormatter.remove_processors_meta,
            structlog.dev.ConsoleRenderer(colors=True),
        ],
    )
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(console_formatter)

    # File Handler (JSON format)
    file_formatter = structlog.stdlib.ProcessorFormatter(
        foreign_pre_chain=shared_processors,
        processors=[
            structlog.stdlib.ProcessorFormatter.remove_processors_meta,
            structlog.processors.JSONRenderer(),
        ],
    )
    file_handler = logging.FileHandler(LOG_FILE)
    file_handler.setFormatter(file_formatter)

    # Set root logger level and handlers
    logging.basicConfig(level=logging.INFO, handlers=[console_handler, file_handler])
    logging.root.setLevel(logging.INFO)
    
    # Also attach our handlers to the overridden loggers so they still print, but only once!
    for logger_name in LOGGERS_TO_OVERRIDE:
        logging_logger = logging.getLogger(logger_name)
        logging_logger.addHandler(console_handler)
        logging_logger.addHandler(file_handler)

    # Return structlog logger
    return structlog.get_logger()

# Create instance
logger = setup_logger()
