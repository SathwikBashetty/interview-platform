"""
Simple in-memory cache with optional Redis backend.
Falls back to in-memory dict if Redis is unavailable.
"""
import json
import logging
import time
from functools import wraps
from typing import Any, Optional
from config import settings

logger = logging.getLogger(__name__)

# In-memory cache (TTL-based)
_memory_cache: dict = {}  # {key: (value, expire_at)}


def _get_from_memory(key: str) -> Optional[Any]:
    if key in _memory_cache:
        value, expire_at = _memory_cache[key]
        if time.time() < expire_at:
            return value
        del _memory_cache[key]
    return None


def _set_in_memory(key: str, value: Any, ttl: int) -> None:
    _memory_cache[key] = (value, time.time() + ttl)


def cache_get(key: str) -> Optional[str]:
    """Get a value from cache (memory or Redis)."""
    if settings.REDIS_ENABLED:
        try:
            import redis
            r = redis.from_url(settings.REDIS_URL)
            val = r.get(key)
            return val.decode("utf-8") if val else None
        except Exception as e:
            logger.warning(f"Redis get failed: {e}. Using memory cache.")
    return _get_from_memory(key)


def cache_set(key: str, value: str, ttl: int = settings.CACHE_TTL_SECONDS) -> None:
    """Set a value in cache."""
    if settings.REDIS_ENABLED:
        try:
            import redis
            r = redis.from_url(settings.REDIS_URL)
            r.setex(key, ttl, value)
            return
        except Exception as e:
            logger.warning(f"Redis set failed: {e}. Using memory cache.")
    _set_in_memory(key, value, ttl)


def cached(key_fn=None, ttl: int = settings.CACHE_TTL_SECONDS):
    """
    Decorator for caching async function results as JSON strings.
    key_fn: callable that takes fn args and returns cache key string.
    """
    def decorator(fn):
        @wraps(fn)
        async def wrapper(*args, **kwargs):
            cache_key = key_fn(*args, **kwargs) if key_fn else f"{fn.__name__}"
            cached_val = cache_get(cache_key)
            if cached_val:
                logger.debug(f"Cache HIT: {cache_key}")
                return json.loads(cached_val)
            result = await fn(*args, **kwargs)
            cache_set(cache_key, json.dumps(result, default=str), ttl)
            return result
        return wrapper
    return decorator
