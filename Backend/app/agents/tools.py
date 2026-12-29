import json
import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.integrations.llm_client import LLMClient

_jobs_cache: List[Dict[str, Any]] = []


def _load_jobs_from_disk() -> List[Dict[str, Any]]:
    path = os.environ.get("JOBS_DATA_PATH", "data/jobs.json")
    if not os.path.exists(path):
        return []
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, list):
            return data
        return data.get("jobs", [])
    except Exception:
        return []


def fetch_jobs(
    criteria: Optional[Dict[str, Any]] = None,
    limit: int = 50,
) -> List[Dict[str, Any]]:
    global _jobs_cache
    if not _jobs_cache:
        _jobs_cache = _load_jobs_from_disk()
    criteria = criteria or {}
    results: List[Dict[str, Any]] = []
    for job in _jobs_cache:
        if _matches_basic_criteria(job, criteria):
            results.append(job)
        if len(results) >= limit:
            break
    return results


def _matches_basic_criteria(job: Dict[str, Any], criteria: Dict[str, Any]) -> bool:
    location = criteria.get("location")
    if location:
        job_loc = (job.get("location") or "").lower()
        if location.lower() not in job_loc:
            return False
    remote = criteria.get("remote")
    if remote is not None and bool(job.get("remote")) != bool(remote):
        return False
    min_salary = criteria.get("min_salary")
    if min_salary:
        job_salary = job.get("salary_max") or job.get("salary") or 0
        try:
            if float(job_salary) < float(min_salary):
                return False
        except (TypeError, ValueError):
            return False
    return True


def filter_jobs_by_criteria(
    jobs: List[Dict[str, Any]], criteria: Dict[str, Any]
) -> List[Dict[str, Any]]:
    if not criteria:
        return list(jobs)
    keywords = [k.lower() for k in criteria.get("keywords", [])]
    excluded = [k.lower() for k in criteria.get("exclude_keywords", [])]
    result: List[Dict[str, Any]] = []
    for job in jobs:
        text = " ".join(
            str(job.get(field, ""))
            for field in ("title", "company", "description", "tags")
        ).lower()
        if keywords and not any(k in text for k in keywords):
            continue
        if excluded and any(k in text for k in excluded):
            continue
        result.append(job)
    return result


def score_job_match(
    resume_profile: Dict[str, Any], job: Dict[str, Any]
) -> float:
    score = 0.0
    candidate_skills = {
        s.lower() for s in resume_profile.get("skills", []) if isinstance(s, str)
    }
    job_text = " ".join(
        str(job.get(field, ""))
        for field in ("title", "description", "tags", "requirements")
    ).lower()
    if candidate_skills:
        hits = sum(1 for s in candidate_skills if s in job_text)
        score += (hits / len(candidate_skills)) * 60.0
    candidate_titles = [
        t.lower() for t in resume_profile.get("preferred_titles", []) if isinstance(t, str)
    ]
    job_title = (job.get("title") or "").lower()
    for title in candidate_titles:
        if title in job_title or job_title in title:
            score += 20.0
            break
    candidate_location = (resume_profile.get("location") or "").lower()
    job_location = (job.get("location") or "").lower()
    if candidate_location and job_location and candidate_location in job_location:
        score += 10.0
    if job.get("remote") and resume_profile.get("remote_ok", True):
        score += 5.0
    experience_years = resume_profile.get("experience_years")
    job_min_exp = job.get("min_experience_years")
    if experience_years is not None and job_min_exp is not None:
        try:
            if float(experience_years) >= float(job_min_exp):
                score += 5.0
        except (TypeError, ValueError):
            pass
    return round(min(score, 100.0), 2)


def generate_digest_summary(
    jobs: List[Dict[str, Any]], resume_profile: Dict[str, Any]
) -> str:
    if not jobs:
        return "No matching jobs found for the current criteria."
    client = LLMClient()
    prompt = (
        "Summarize the following job matches for the candidate in 4-6 bullet points.\n"
        f"Candidate skills: {resume_profile.get('skills', [])}\n"
        f"Jobs: {json.dumps(jobs[:10], indent=2)}\n"
    )
    try:
        return client.complete(prompt)
    except Exception:
        lines = [
            f"- {j.get('title', 'Role')} at {j.get('company', 'Company')} "
            f"(score {j.get('match_score', 0)})"
            for j in jobs[:10]
        ]
        return "\n".join(lines)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()