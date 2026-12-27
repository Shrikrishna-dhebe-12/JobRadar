import type { JobList, JobStats } from "../types/job";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (!BASE_URL) {
    throw new Error("Set EXPO_PUBLIC_API_URL in mobile/.env");
  }

  const response = await fetch(`${BASE_URL}${path}`, options);

  if (!response.ok) {
    throw new Error(`API request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export function getJobs(page = 1): Promise<JobList> {
  return request(`/jobs?page=${page}&page_size=20`);
}

export function getStats(): Promise<JobStats> {
  return request("/jobs/stats");
}

export function triggerScan(): Promise<{ status: string }> {
  return request("/webhook/trigger-scan", {
    method: "POST",
  });
}