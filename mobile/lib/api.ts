const BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://jobradar-backend.onrender.com";

class ApiClient {
  private apiKey: string | null = null;

  private async get(path: string): Promise<{ status: number; data: unknown }> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(`${BASE_URL.replace(/\/+$/, "")}${path}`, {
        method: "GET",
        headers: this.apiKey
          ? { Authorization: `Bearer ${this.apiKey}` }
          : undefined,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      return { status: response.status, data: await response.json() };
    } finally {
      clearTimeout(timeout);
    }
  }

  setApiKey(key: string) {
    this.apiKey = key;
  }

  async health(): Promise<boolean> {
    try {
      const res = await this.get("/health");
      return res.status === 200;
    } catch {
      return false;
    }
  }

  async getJobs(): Promise<any[]> {
    const res = await this.get("/api/jobs");
    const data = res.data as any;
    return data?.jobs ?? data ?? [];
  }

  async getJob(id: string): Promise<any> {
    const res = await this.get(`/api/jobs/${id}`);
    return res.data;
  }
}

export const api = new ApiClient();