
const API_BASE_URL = "http://127.0.0.1:8000";

export interface Client {
  id: number;
  business_name: string;
  industry: string | null;
  website: string | null;
  contact_email: string | null;
  description: string | null;
  owner_id: number;
}

export interface ClientCreate {
  business_name: string;
  industry?: string;
  website?: string;
  contact_email?: string;
  description?: string;
}

async function handleResponse(response: Response) {
  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.detail || `Request failed: ${response.status}`
    );
  }

  return result;
}

// Retrieve all clients belonging to the logged-in user.
export async function getClients(
  token: string
): Promise<Client[]> {
  const response = await fetch(`${API_BASE_URL}/api/clients/`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return handleResponse(response);
}

// Create a new client.
export async function createClient(
  token: string,
  data: ClientCreate
): Promise<Client> {
  const response = await fetch(`${API_BASE_URL}/api/clients/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse(response);
}

// Retrieve one client by ID.
export async function getClient(
  token: string,
  clientId: number
): Promise<Client> {
  const response = await fetch(
    `${API_BASE_URL}/api/clients/${clientId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return handleResponse(response);
}

// Delete a client.
export async function deleteClient(
  token: string,
  clientId: number
) {
  const response = await fetch(
    `${API_BASE_URL}/api/clients/${clientId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return handleResponse(response);
}
