import os
from langchain_community.document_loaders import PyPDFLoader
from langchain_openai import ChatOpenAI
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import PydanticOutputParser
from pydantic import BaseModel, Field
from typing import List
import tempfile
from custom_logger import logger
from custom_exception import AIServiceError

# Define the output structure for the LLM
class SyllabusSubject(BaseModel):
    course_code: str = Field(description="The course code, e.g., 410241")
    course_name: str = Field(description="The full name of the course")
    L: int = Field(description="Lecture hours per week")
    T: int = Field(description="Tutorial hours per week")
    P: int = Field(description="Practical hours per week")

class SyllabusList(BaseModel):
    subjects: List[SyllabusSubject]

class AIService:
    def __init__(self):
        # Initialize LLM - defaulting to OpenAI, but can switch to Gemini
        # Ensure API keys are set in environment variables
        openai_key = os.getenv("OPENAI_API_KEY")
        google_key = os.getenv("GOOGLE_API_KEY")
        
        if openai_key and not openai_key.startswith("your_openai"):
            self.llm = ChatOpenAI(model="gpt-4o", temperature=0)
        elif google_key and not google_key.startswith("your_google"):
            self.llm = ChatGoogleGenerativeAI(model="gemini-2.5-flash-lite", temperature=0)
        else:
            logger.warning("No valid API Key found for AI Service.")
            self.llm = None
        
        if self.llm:
            logger.debug("AIService initialized", model=getattr(self.llm, 'model_name', 'Unknown'))

    async def extract_syllabus_from_pdf(self, file_content: bytes, filename: str) -> List[dict]:
        if not self.llm:
            raise AIServiceError("LLM not initialized. Please set OPENAI_API_KEY or GOOGLE_API_KEY.", context={"filename": filename})

        # Save bytes to a temp file for PyPDFLoader
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as temp_pdf:
            temp_pdf.write(file_content)
            temp_pdf_path = temp_pdf.name

        try:
            loader = PyPDFLoader(temp_pdf_path)
            pages = loader.load()
            
            # Filter pages 4-9 as per PRD (Indices 3-8)
            # Adjusting to be safe: extract text from these pages
            target_pages = pages[3:9] if len(pages) >= 9 else pages
            context_text = "\n".join([p.page_content for p in target_pages])

            # Setup Parser
            parser = PydanticOutputParser(pydantic_object=SyllabusList)

            logger.debug("Configuring LLM Prompt...")
            # Setup Prompt
            prompt = PromptTemplate(
                template="""
                You are an expert academic administrator. Extract the course structure from the following syllabus text.
                
                STRICT extraction rules:
                1. Look ONLY for the main "Teaching Scheme" or "Course Structure" table which has columns like "Course Code", "Course Name", "Teaching Scheme (Hours/Week)".
                2. Extract ONLY the rows present in this main table.
                3. Do NOT extract lists of internal elective options (e.g., "Elective III Modules", "Audit Course Options") that appear typically below the main table.
                4. If the main table lists a subject generically like "Elective III" or "Elective IV", extract that generic name and its hours. Do NOT replace it with the specific elective subject names listed elsewhere.
                5. Extract: Course Code, Course Name, Lectures (L), Tutorials (T), Practicals (P).
                6. If a value is missing or marked as '-', set it to 0.
                
                Text content:
                {context}
                
                {format_instructions}
                """,
                input_variables=["context"],
                partial_variables={"format_instructions": parser.get_format_instructions()}
            )

            chain = prompt | self.llm | parser
            logger.debug("Invoking LLM chain... (this might take time)")
            result = chain.invoke({"context": context_text})
            logger.debug("LLM invocation complete.")
            
            # Convert to dict for API response
            return [subject.dict() for subject in result.subjects]

        finally:
            os.remove(temp_pdf_path)

    async def get_chatbot_response(self, query: str, timetable_context: str):
        if not self.llm:
             return "AI Service not available."
        
        # Simple RAG-like prompt for now
        prompt = f"""
        You are an intelligent assistant for a university timetable system.
        Answer the user's question based ONLY on the provided timetable data.
        
        Timetable Data:
        {timetable_context}
        
        User Question: {query}
        
        Answer:
        """
        response = self.llm.invoke(prompt)
        return response.content
