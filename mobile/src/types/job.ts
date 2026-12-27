export interface Job {
  id: number;
  title: string;
  company: string | null;
  location: string | null;
  url: string;
  description: string | null;
  source: string | null;
  match_score: number | null;
  match_reason: string | null;
  created_at: string;
}

export interface JobList {
  items: Job[];
  total: number;
  page: number;
  page_size: number;
}

export interface JobStats {
  total_jobs: number;
  strong_matches: number;
  jobs_today: number;
}