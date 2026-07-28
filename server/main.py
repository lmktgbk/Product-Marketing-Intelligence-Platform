from fastapi import FastAPI

# Create the FastAPI application instance
app = FastAPI()

# Health check / root endpoint
# Decorator:  Registers the function below as the handler for GET requests to "/".
@app.get("/")
def read_root():
    return {"status": "Content Factory API is now running"}





# Dev Server Run:
# python -m uvicorn main:app --reload
#
# Docs:
# http://127.0.0.1:8000/docs