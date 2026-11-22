from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.settings import settings

app = FastAPI(title="sky-chat-backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}

# ### app/main.py —— 应用入口 + 唯一路由（P1 唯一的"业务"）
# 功能 ：整个后端服务的启动入口，创建 FastAPI 实例、注册中间件、定义路由。