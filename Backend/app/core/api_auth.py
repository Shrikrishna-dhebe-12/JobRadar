<<<<<<< HEAD
import hmac
import os

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse


class ApiKeyMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        path = request.url.path.rstrip("/")
        if not path.startswith("/api/v1") or path == "/api/v1/health":
            return await call_next(request)

        key = os.getenv("JOBRADAR_API_KEY", "")
        required = os.getenv("REQUIRE_API_KEY", "").lower() in {"1", "true", "yes"}
        if not key and not required:
            return await call_next(request)
        if len(key) < 32:
            return JSONResponse({"detail": "API authentication is not configured"}, status_code=503)

        supplied = request.headers.get("X-API-Key", "")
        if not hmac.compare_digest(supplied.encode(), key.encode()):
            return JSONResponse({"detail": "Invalid or missing API key"}, status_code=401)
        return await call_next(request)
=======
import hmac
import os

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse


class ApiKeyMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        path = request.url.path.rstrip("/")
        if not path.startswith("/api/v1") or path == "/api/v1/health":
            return await call_next(request)

        key = os.getenv("JOBRADAR_API_KEY", "")
        required = os.getenv("REQUIRE_API_KEY", "").lower() in {"1", "true", "yes"}
        if not key and not required:
            return await call_next(request)
        if len(key) < 32:
            return JSONResponse({"detail": "API authentication is not configured"}, status_code=503)

        supplied = request.headers.get("X-API-Key", "")
        if not hmac.compare_digest(supplied.encode(), key.encode()):
            return JSONResponse({"detail": "Invalid or missing API key"}, status_code=401)
        return await call_next(request)
>>>>>>> 627fa8ab (deployment add to JobRadar)
