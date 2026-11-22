from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    auth_secret: str = ""
    database_url: str = ""
    siliconflow_api_key: str = ""
    siliconflow_base_url: str = "https://api.siliconflow.cn/v1"
    tavily_api_key: str = ""
    cors_origins: list[str] = []


settings = Settings()

# ### app/settings.py —— 环境变量配置---类似env文件
# 功能 ：从 .env 文件读取环境变量，提供给应用其他部分使用。