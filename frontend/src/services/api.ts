
const API_BASE_URL = "http://127.0.0.1:8000";

export interface HealthResponse {
  status: string;
  application: string;
}

export async function checkBackendHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/api/health`);

  if (!response.ok) {
    throw new Error("Unable to connect to AgencyOS AI backend");
  }

  return response.json() as Promise<HealthResponse>;
}
