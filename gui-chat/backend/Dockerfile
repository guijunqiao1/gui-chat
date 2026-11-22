FROM python:3.12-slim

WORKDIR /srv/backend

COPY pyproject.toml ./
COPY app ./app

RUN pip install --no-cache-dir .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]


# ### Dockerfile —— 容器镜像构建
# 功能 ：定义如何把这个 Python 服务打成可部署的容器镜像（P11 接入 docker-compose 的前提）。