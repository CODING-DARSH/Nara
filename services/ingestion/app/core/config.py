from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    app_name: str = "NARA Ingestion Service"
    environment: str = "development"
    debug: bool = False

    # Neon DB
    database_url: str

    # Redis
    redis_url: str



    # JWT
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    cors_origins: str = "*"
    ml_inference_url: str = "http://ml-inference-service:8004"

    class Config:
        env_file = ".env"
        case_sensitive = False
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()




