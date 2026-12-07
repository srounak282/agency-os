
const API_BASE_URL = "http://127.0.0.1:8000";

export interface Campaign {
  id: number;
  campaign_name: string;
  platform: string;
  status: string;
  objective: string | null;
  budget: number;
  client_id: number;
}

export interface CampaignCreate {
  campaign_name: string;
  platform: string;
  objective?: string;
  budget: number;
  client_id: number;
  start_date?: string;
  end_date?: string;
}

export interface CampaignUpdate {
  campaign_name?: string;
  platform?: string;
  objective?: string | null;
  budget?: number;
  client_id?: number;
  start_date?: string | null;
  end_date?: string | null;
  status?: "draft" | "active" | "paused" | "completed";
}

export type CampaignStatus =
  | "draft"
  | "active"
  | "paused"
  | "completed";

async function handleResponse(response: Response) {
  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.detail || `Request failed: ${response.status}`
    );
  }

  return result;
}

export async function getCampaigns(
  token: string
): Promise<Campaign[]> {
  const response = await fetch(`${API_BASE_URL}/api/campaigns/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return handleResponse(response);
}

export async function createCampaign(
  token: string,
  data: CampaignCreate
): Promise<Campaign> {
  const response = await fetch(`${API_BASE_URL}/api/campaigns/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse(response);
}

export async function updateCampaign(
  token: string,
  campaignId: number,
  data: CampaignUpdate
): Promise<Campaign> {
  const response = await fetch(
    `${API_BASE_URL}/api/campaigns/${campaignId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  );

  return handleResponse(response);
}

export async function updateCampaignStatus(
  token: string,
  campaignId: number,
  status: CampaignStatus
): Promise<Campaign> {
  const response = await fetch(
    `${API_BASE_URL}/api/campaigns/${campaignId}/status?status=${status}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return handleResponse(response);
}

export async function deleteCampaign(
  token: string,
  campaignId: number
) {
  const response = await fetch(
    `${API_BASE_URL}/api/campaigns/${campaignId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return handleResponse(response);
}
