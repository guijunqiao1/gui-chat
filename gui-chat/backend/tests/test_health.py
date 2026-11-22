from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_returns_ok():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    
# ### tests/test_health.py —— P1 的自动化验收
# 功能 ：把"验收标准 curl 返回 200 + {"status":"ok"}"变成可重复执行的测试，不靠手点。
