import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

MONGO_DETAILS = os.getenv("MONGO_DETAILS", "mongodb://localhost:27017")


client = AsyncIOMotorClient(MONGO_DETAILS)

database = client.timetable_db
from custom_logger import logger
logger.info("MongoDB client connected", database="timetable_db")

# Collections
syllabus_collection = database.syllabus
timetables_collection = database.timetables
users_collection = database.users
