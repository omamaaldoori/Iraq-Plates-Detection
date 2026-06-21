from fastapi import FastAPI, File, UploadFile, Form
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from celery.result import AsyncResult
from tasks import process_plate_task
import logging
import smtplib
from email.mime.text import MIMEText
from dotenv import load_dotenv
import os

# .env dosyasini yukle
load_dotenv()

# Ortam degiskenlerini al
EMAIL_ADDRESS = os.getenv("EMAIL_ADDRESS")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")
RECEIVER_EMAIL = os.getenv("RECEIVER_EMAIL")

# Log yapilandirmasi
logging.basicConfig(level=logging.INFO, filename='app.log', format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Plaka isleme istegi
@app.post("/process_plate/")
async def process_plate(file: UploadFile = File(...)):
    logger.info(f"Yeni istek: {file.filename}")
    try:
        file_content = await file.read()
        task = process_plate_task.delay(file_content, file.filename, file.content_type)
        return {"task_id": task.id, "status": "Processing started"}
    except Exception as e:
        logger.error(f"Hata olustu: {str(e)}")
        return JSONResponse(status_code=500, content={"error": f"Hata olustu: {str(e)}"})

# Gorev durumu sorgulama
@app.get("/task_status/{task_id}")
async def task_status(task_id: str):
    task = AsyncResult(task_id)
    if task.state == 'PENDING':
        return {"status": "Processing"}
    elif task.state == 'SUCCESS':
        return {"status": "Completed", "result": task.result}
    else:
        return {"status": "Failed", "error": str(task.result)}

# Geri bildirim alma ve e-posta gonderme
@app.post("/feedback/")
async def receive_feedback(feedback: str = Form(...)):
    logger.info(f"Geri bildirim alindi: {feedback}")
    if not feedback or len(feedback.strip()) == 0:
        return JSONResponse(status_code=400, content={"message": "Mesaj bos olamaz!"})

    msg = MIMEText(feedback)
    msg['Subject'] = "Yeni Geri Bildirim - Irak Plaka Tanima Sistemi"
    msg['From'] = EMAIL_ADDRESS
    msg['To'] = RECEIVER_EMAIL

    try:
        with smtplib.SMTP('smtp.gmail.com', 587) as server:
            server.starttls()
            server.login(EMAIL_ADDRESS, EMAIL_PASSWORD)
            server.send_message(msg)
    except Exception as e:
        logger.error(f"E-posta gonderilemedi: {str(e)}")
        return JSONResponse(status_code=500, content={"message": f"E-posta gonderilemedi: {str(e)}"})

    return {"message": "Geri bildiriminiz icin tesekkur ederiz! E-posta gonderildi."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
