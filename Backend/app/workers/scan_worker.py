import asyncio
import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.agents.job_radar_agent import JobRadarAgent
from app.integrations.notification_client import NotificationClient

logger = logging.getLogger("jobradar.scan_worker")


class ScanWorker:
    def __init__(
        self,
        agent: Optional[JobRadarAgent] = None,
        notifier: Optional[NotificationClient] = None,
        interval_seconds: int = 3600,
    ):
        self.agent = agent or JobRadarAgent()
        self.notifier = notifier or NotificationClient()
        self.interval_seconds = interval_seconds
        self._running = False
        self._task: Optional[asyncio.Task] = None

    async def run_once(
        self,
        resume_profile: Dict[str, Any],
        criteria: Optional[Dict[str, Any]] = None,
        notify_email: Optional[str] = None,
        notify_phone: Optional[str] = None,
    ) -> Dict[str, Any]:
        loop = asyncio.get_event_loop()
        result = await loop.run_in_executor(
            None, self.agent.run_scan, resume_profile, criteria
        )
        result["scanned_at"] = datetime.now(timezone.utc).isoformat()
        if notify_email and result.get("top_jobs"):
            loop.run_in_executor(
                None,
                self.notifier.send_digest,
                notify_email,
                result.get("summary", ""),
                notify_phone,
            )
        return result

    async def _loop(
        self,
        resume_profile: Dict[str, Any],
        criteria: Optional[Dict[str, Any]],
        notify_email: Optional[str],
        notify_phone: Optional[str],
    ) -> None:
        while self._running:
            try:
                await self.run_once(
                    resume_profile=resume_profile,
                    criteria=criteria,
                    notify_email=notify_email,
                    notify_phone=notify_phone,
                )
            except Exception as exc:
                logger.exception("Scan cycle failed: %s", exc)
            await asyncio.sleep(self.interval_seconds)

    def start(
        self,
        resume_profile: Dict[str, Any],
        criteria: Optional[Dict[str, Any]] = None,
        notify_email: Optional[str] = None,
        notify_phone: Optional[str] = None,
    ) -> None:
        if self._running:
            return
        self._running = True
        self._task = asyncio.create_task(
            self._loop(resume_profile, criteria, notify_email, notify_phone)
        )

    async def stop(self) -> None:
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None

    async def scan_batch(
        self,
        profiles: List[Dict[str, Any]],
        criteria: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        for profile in profiles:
            try:
                res = await self.run_once(profile, criteria)
                results.append({"profile_id": profile.get("id"), "result": res})
            except Exception as exc:
                results.append(
                    {"profile_id": profile.get("id"), "error": str(exc)}
                )
        return results