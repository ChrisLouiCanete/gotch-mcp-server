const DEFAULT_BASE_URL =
  "https://serbiz-backend-610969310783.asia-southeast1.run.app";

export class GotchApiError extends Error {
  constructor(
    public status: number,
    public detail: string,
  ) {
    super(`Gotch API error (${status}): ${detail}`);
    this.name = "GotchApiError";
  }
}

export class GotchApiClient {
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.GOTCH_API_KEY ?? "";
    if (!this.apiKey) {
      throw new GotchApiError(
        401,
        "GOTCH_API_KEY environment variable is required",
      );
    }
    this.baseUrl = (
      process.env.GOTCH_API_BASE_URL ?? DEFAULT_BASE_URL
    ).replace(/\/$/, "");
  }

  private async request(
    method: string,
    path: string,
    body?: unknown,
    params?: Record<string, string>,
  ): Promise<unknown> {
    const url = new URL(`/v1${path}`, this.baseUrl);
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) {
          url.searchParams.set(k, v);
        }
      }
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
    };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const json = await res.json();
    if (!res.ok) {
      const detail =
        typeof json === "object" && json !== null && "detail" in json
          ? String((json as Record<string, unknown>).detail)
          : JSON.stringify(json);
      throw new GotchApiError(res.status, detail);
    }
    return json;
  }

  async get(
    path: string,
    params?: Record<string, string>,
  ): Promise<unknown> {
    return this.request("GET", path, undefined, params);
  }

  async post(path: string, body?: unknown): Promise<unknown> {
    return this.request("POST", path, body);
  }
}
