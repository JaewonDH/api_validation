# FastAPI Backend (App) + Mock Target 공용 베이스 이미지
FROM python:3.12-slim

WORKDIR /code

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY mock_target ./mock_target

# 기본은 App 서비스. docker-compose 에서 mock 서비스는 command 로 override.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
