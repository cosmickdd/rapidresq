FROM python:3.11-slim
WORKDIR /code
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
COPY requirements.txt /code/
RUN apt-get update && apt-get install -y \
	build-essential \
	libpq-dev \
	gcc \
	gdal-bin \
	libgdal-dev \
	libgeos-dev \
	libproj-dev \
	proj-bin \
	&& rm -rf /var/lib/apt/lists/*
ENV LD_LIBRARY_PATH=/usr/lib
ENV GDAL_LIBRARY_PATH=/usr/lib/libgdal.so
RUN pip install --upgrade pip
RUN pip install -r requirements.txt
COPY . /code/
CMD ["gunicorn", "rapidresq.wsgi:application", "-b", "0.0.0.0:8000"]
