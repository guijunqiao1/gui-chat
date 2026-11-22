## app/__init__.py —— 应用入口 + 唯一路由（P1 唯一的"业务"）---没有该文件会导致from app import settings 报错,该文件属于默认配置app全局变量，不可缺失
# 功能 ：整个后端服务的启动入口，创建 FastAPI 实例、注册中间件、定义路由。