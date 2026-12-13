"""
ML Inference Service — Configuration
All settings from environment variables with sane dev defaults.
"""
from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # ── Service ───────────────────────────────────────────────
    service_name: str = "ml-inference"
    environment: str = "development"
    log_level: str = "INFO"

    # ── Databases ─────────────────────────────────────────────
    # Neon (user data — food_events, food_event_nutrition)
    neon_database_url: str

    # Same Neon project now also holds nutrition_kb/restaurants
    # (previously a separate local Postgres, now consolidated)
    local_database_url: str

    # ── Redis (cache + streams, replaces Kafka) ────────────────
    redis_url: str
    kafka_consumer_group_enrichment: str = "ml-enrichment-workers"
    cors_origins: str = "*"

    # ── NER ───────────────────────────────────────────────────
    spacy_model: str = "en_core_web_sm"

    # ── Fuzzy Matching ────────────────────────────────────────
    # Minimum score (0-100) for a fuzzy match to be accepted
    fuzzy_match_threshold: int = 80

    # ── Metrics ───────────────────────────────────────────────
    # How many recent latency samples to keep in memory for reporting
    metrics_window_size: int = 1000

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()