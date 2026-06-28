from fastapi import FastAPI, HTTPException
import json
import pymysql
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai
import os
from google.genai import types
load_dotenv()
app = FastAPI(title="Mercari Auto-Listing API")
gemini_api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=gemini_api_key)
origins = [
    "http://localhost:5173",  # Vite's default local development port
    "http://127.0.0.1:5173",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,       # Only allow your React app to connect
    allow_credentials=True,
    allow_methods=["*"],         # Allows POST, GET, OPTIONS, etc.
    allow_headers=["*"],         # Allows all headers (Content-Type, etc.)
)
def connection_():
    return pymysql.connect(
        host=os.getenv("DB_HOST"),
        user=os.getenv("DB_USER"),         
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME"),
        cursorclass=pymysql.cursors.DictCursor
    )
class ItemReqbyuser(BaseModel):
    item_name: str
    category: str
    item_condition: int
class AIListingResponse(BaseModel):
    title: str
    suggested_price: float
    description: str    
@app.post("/generate-listing")
def generate_listing(request: ItemReqbyuser):
    try:
        # 1. Ask the "Librarian" to find similar items
        connection = connection_()
        with connection.cursor() as cursor:
            # Look for items with similar names in the database
            sql = "SELECT AVG(sold_price) as avg_price FROM sales_history WHERE category = %s"
            cursor.execute(sql, (request.category,))
            result = cursor.fetchone()
            
            # If we found data, use it. If not, default to 0.
            avg_price = result['avg_price'] if result['avg_price'] else 0
            
        # 2. Tell the "Brain" (OpenAI) to write the listing
        prompt = f"""
        You are an expert e-commerce copywriter. 
        A user wants to sell a '{request.item_name}' in condition level {request.item_condition}/4.
        Our database shows similar items in the '{request.category}' category sell for an average of ${avg_price}.
        
        Write a highly clickable marketplace listing including:
        1. An SEO-optimized Title
        2. A recommended listing price (factor in the condition and historical average)
        3. A short, persuasive description
        """

        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=AIListingResponse,
            ),
        )
        structured_ai_data = json.loads(response.text)

        # 3. Return the intelligent response to the user
        return {
            "status": "success",
            "historical_average_used":float(avg_price),
            "ai_listing": response.text
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if 'connection' in locals() and connection.open:
            connection.close()
@app.get("/")
def read_root():
    return {"message": "The Auto-Listing API is running!"}
@app.get("/items")
def get_historical_items():
    try:
        connection = connection_()
        with connection.cursor() as cursor:
            # Query the table you built earlier
            sql = "SELECT * FROM sales_history"
            cursor.execute(sql)
            result = cursor.fetchall()
            
        return {"status": "success", "data": result}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # Always close the connection to prevent memory leaks
        if 'connection' in locals() and connection.open:
            connection.close()