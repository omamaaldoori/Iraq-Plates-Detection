from celery import Celery
import requests
import logging

# Log yapılandırması
logging.basicConfig(
    level=logging.INFO,
    filename='app.log',
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Celery yapılandırması
app = Celery('tasks', broker='redis://localhost:6379/0', backend='redis://localhost:6379/0')
app.conf.task_serializer = 'json'
app.conf.accept_content = ['json']
app.conf.result_serializer = 'json'

CROP_API_URL = "http://localhost:8000/crop_plate/"
DETECT_API_URL = "http://localhost:8001/predict_plate/"

@app.task
def process_plate_task(file_content, filename, content_type):
    logger.info(f"Processing file: {filename}")
    try:
        # Cropping API'sine istek
        crop_response = requests.post(CROP_API_URL, files={"file": (filename, file_content, content_type)})
        
        if crop_response.status_code != 200:
            logger.error("Crop API failed")
            return {"error": "Plaka croplama başarısız"}

        # Kırpılmış görseli kaydet
        with open("crop.png", "wb") as f:
            f.write(crop_response.content)

        # Detect API'sine kırpılmış görseli gönder
        with open("crop.png", "rb") as f:
            detect_response = requests.post(DETECT_API_URL, files={"file": ("crop.png", f, "image/png")})

        if detect_response.status_code != 200:
            logger.error("Detect API failed")
            return {"error": "Plaka tanıma başarısız"}

        # Detect API'sinden gelen sonucu al
        result = detect_response.json()
        logger.info(f"Successful response: {result}")
        
        # Hem plate_text hem result_image döndür
        if "plate_text" in result and "result_image" in result:
            return {"plate_text": result["plate_text"], "result_image": result["result_image"]}
        else:
            logger.error("Detect API response formatı hatalı")
            return {"error": "Tanıma sonucu formatı hatalı"}

    except Exception as e:
        logger.error(f"Exception occurred: {str(e)}")
        return {"error": f"Bir hata oluştu: {str(e)}"}