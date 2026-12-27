import os

import httpx

from ..core.config import settings


async def trigger_scan() -> dict:
    if not settings.n8n_webhook_url:
        raise RuntimeError("N8N_WEBHOOK_URL is not configured")

    skills = [
        skill.strip()
        for skill in os.getenv("JOBRADAR_PROFILE_SKILLS", "").split(",")
        if skill.strip()
    ]
    if not skills:
        raise RuntimeError("Set JOBRADAR_PROFILE_SKILLS before starting a scan")

    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(
            settings.n8n_webhook_url,
            json={"resume_profile": {"skills": skills}},
        )
        response.raise_for_status()

    return {"status": "started"}
