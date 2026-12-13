import redis.asyncio as aioredis
from app.core.config import get_settings

settings = get_settings()
_redis_client = None


async def get_redis() -> aioredis.Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = aioredis.from_url(
            settings.redis_url,
            encoding="utf-8",
            decode_responses=True,
        )
    return _redis_client


async def close_redis():
    global _redis_client
    if _redis_client:
        await _redis_client.aclose()
        _redis_client = None


async def invalidate_user_caches(user_id: str, include_foodgraph: bool = True):
    """Invalidate user-intelligence and recommendation caches in shared Redis."""
    try:
        redis = await get_redis()
        if include_foodgraph:
            await redis.delete(f"foodgraph:{user_id}")
        await redis.delete(f"insights:{user_id}")
        async for key in redis.scan_iter(match=f"recs:{user_id}:*"):
            await redis.delete(key)
    except Exception:
        pass

