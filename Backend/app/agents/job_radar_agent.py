import json
from typing import Any, Dict, List, Optional

from app.agents.tools import (
    fetch_jobs,
    score_job_match,
    filter_jobs_by_criteria,
    generate_digest_summary,
)
from app.integrations.llm_client import LLMClient


class JobRadarAgent:
    def __init__(self, llm_client: Optional[LLMClient] = None):
        self.llm_client = llm_client or LLMClient()

    def run_scan(
        self,
        resume_profile: Dict[str, Any],
        criteria: Optional[Dict[str, Any]] = None,
        limit: int = 50,
    ) -> Dict[str, Any]:
        criteria = criteria or {}
        raw_jobs = fetch_jobs(criteria=criteria, limit=limit)
        filtered = filter_jobs_by_criteria(raw_jobs, criteria)
        scored: List[Dict[str, Any]] = []
        for job in filtered:
            score = score_job_match(resume_profile, job)
            enriched = dict(job)
            enriched["match_score"] = score
            scored.append(enriched)
        scored.sort(key=lambda j: j.get("match_score", 0), reverse=True)
        top_jobs = scored[:20]
        summary = generate_digest_summary(top_jobs, resume_profile)
        return {
            "total_fetched": len(raw_jobs),
            "total_filtered": len(filtered),
            "top_jobs": top_jobs,
            "summary": summary,
        }

    def explain_match(
        self, resume_profile: Dict[str, Any], job: Dict[str, Any]
    ) -> str:
        prompt = (
            "You are a career matching assistant. Explain in 3-4 sentences why "
            "this candidate matches or does not match the job.\n\n"
            f"Candidate profile:\n{json.dumps(resume_profile, indent=2)}\n\n"
            f"Job:\n{json.dumps(job, indent=2)}\n"
        )
        return self.llm_client.complete(prompt)

    def build_digest(
        self, resume_profile: Dict[str, Any], jobs: List[Dict[str, Any]]
    ) -> str:
        prompt = (
            "Create a concise job digest for the candidate below. "
            "Group by match quality and highlight top 5 opportunities.\n\n"
            f"Candidate:\n{json.dumps(resume_profile, indent=2)}\n\n"
            f"Jobs:\n{json.dumps(jobs, indent=2)}\n"
        )
        return self.llm_client.complete(prompt)