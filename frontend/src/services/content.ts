
const API_BASE_URL = "http://127.0.0.1:8000";

export type ContentStatus =
  | "draft"
  | "scheduled"
  | "publishing"
  | "published"
  | "failed";

export type ContentType =
  | "post"
  | "reel"
  | "story"
  | "carousel"
  | "video";

export interface ContentPost {
  id: number;
  title: string;
  platform: string;
  content_type: ContentType;
  topic: string | null;
  caption: string | null;
  hashtags: string | null;
  status: ContentStatus;
  generated_by_ai: boolean;
  campaign_id: number | null;

  scheduled_at: string | null;
  image_url: string | null;
  instagram_media_id: string | null;
  published_at: string | null;
  publish_error: string | null;
}

export interface ContentCreate {
  title: string;
  platform: string;
  content_type: ContentType;
  topic?: string;
  caption?: string;
  hashtags?: string;
  campaign_id?: number | null;
  scheduled_at?: string;
}

export interface ContentUpdate {
  title?: string;
  platform?: string;
  content_type?: ContentType;
  topic?: string | null;
  caption?: string | null;
  hashtags?: string | null;
  status?: ContentStatus;
  campaign_id?: number | null;
  scheduled_at?: string | null;
}

export interface GenerateContentRequest {
  topic: string;
  platform: string;
  content_type: ContentType;
  tone: string;
  target_audience: string;
}

export interface GenerateContentResponse {
  generated_content: string;
  platform: string;
  content_type: ContentType;
}

export interface InstagramPublishRequest {
  image_url: string;
  caption: string;
}

export interface InstagramPublishResponse {
  status: string;
  message: string;
  instagram_username: string;
  instagram_media_id: string | null;
}

export interface ScheduleInstagramPostRequest {
  image_url: string;
  caption: string;
  scheduled_at: string;
}

async function handleResponse<T>(response: Response): Promise<T> {
  const result = await response.json();

  if (!response.ok) {
    const detail = result.detail;

    const message =
      typeof detail === "string"
        ? detail
        : detail?.message ||
          result.message ||
          `Request failed: ${response.status}`;

    throw new Error(message);
  }

  return result as T;
}

export async function getContents(
  token: string
): Promise<ContentPost[]> {
  const response = await fetch(`${API_BASE_URL}/api/content/`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return handleResponse<ContentPost[]>(response);
}

export async function generateContent(
  token: string,
  data: GenerateContentRequest
): Promise<GenerateContentResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/content/generate`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  );

  return handleResponse<GenerateContentResponse>(response);
}

export async function generateAndSaveContent(
  token: string,
  data: GenerateContentRequest
): Promise<ContentPost> {
  const response = await fetch(
    `${API_BASE_URL}/api/content/generate-and-save`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  );

  return handleResponse<ContentPost>(response);
}

export async function createContent(
  token: string,
  data: ContentCreate
): Promise<ContentPost> {
  const response = await fetch(`${API_BASE_URL}/api/content/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse<ContentPost>(response);
}

export async function updateContent(
  token: string,
  contentId: number,
  data: ContentUpdate
): Promise<ContentPost> {
  const response = await fetch(
    `${API_BASE_URL}/api/content/${contentId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  );

  return handleResponse<ContentPost>(response);
}

export async function deleteContent(
  token: string,
  contentId: number
): Promise<unknown> {
  const response = await fetch(
    `${API_BASE_URL}/api/content/${contentId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return handleResponse<unknown>(response);
}

// Schedule an existing content post for automatic Instagram publishing.
export async function scheduleInstagramPost(
  token: string,
  contentId: number,
  data: ScheduleInstagramPostRequest
): Promise<ContentPost> {
  const response = await fetch(
    `${API_BASE_URL}/api/content/${contentId}/schedule-instagram`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  );

  return handleResponse<ContentPost>(response);
}

// Publish an image post directly to Instagram.
export async function publishInstagramImage(
  data: InstagramPublishRequest
): Promise<InstagramPublishResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/instagram/publish-image`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  );

  return handleResponse<InstagramPublishResponse>(response);
}
