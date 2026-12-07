
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Plus,
  Search,
  Trash2,
  Globe,
  Mail,
  Building2,
  X,
  RefreshCw,
} from "lucide-react";

import {
  getClients,
  createClient,
  deleteClient,
  type Client,
  type ClientCreate,
} from "./services/clients";

interface ClientsPageProps {
  token: string;
}

export default function ClientsPage({ token }: ClientsPageProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [form, setForm] = useState<ClientCreate>({
    business_name: "",
    industry: "",
    website: "",
    contact_email: "",
    description: "",
  });

  async function loadClients() {
    setLoading(true);
    setError("");

    try {
      const data = await getClients(token);
      setClients(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load clients"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClients();
  }, [token]);

  const filteredClients = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return clients;

    return clients.filter((client) =>
      [
        client.business_name,
        client.industry,
        client.contact_email,
      ].some((value) => value?.toLowerCase().includes(query))
    );
  }, [clients, search]);

  async function handleCreateClient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const newClient = await createClient(token, {
        business_name: form.business_name.trim(),
        industry: form.industry?.trim() || undefined,
        website: form.website?.trim() || undefined,
        contact_email: form.contact_email?.trim() || undefined,
        description: form.description?.trim() || undefined,
      });

      setClients((previous) => [newClient, ...previous]);

      setForm({
        business_name: "",
        industry: "",
        website: "",
        contact_email: "",
        description: "",
      });

      setShowForm(false);
      setSuccess("Client added successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create client"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteClient(clientId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this client? This action cannot be undone."
    );

    if (!confirmed) return;

    setDeletingId(clientId);
    setError("");
    setSuccess("");

    try {
      await deleteClient(token, clientId);

      setClients((previous) =>
        previous.filter((client) => client.id !== clientId)
      );

      setSuccess("Client deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete client"
      );
    } finally {
      setDeletingId(null);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 13px",
    border: "1px solid #E2E8F0",
    borderRadius: 9,
    fontSize: 13,
    outline: "none",
    background: "#FFFFFF",
    color: "#172033",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: 12,
    fontWeight: 650,
    color: "#475569",
    marginBottom: 7,
  };

  return (
    <div style={{ padding: "0 0 25px", color: "#172033" }}>
      <section
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 15,
          flexWrap: "wrap",
          marginBottom: 23,
        }}
      >
        <div>
          <h2 style={{ fontSize: 21, margin: "0 0 6px" }}>
            Client Management
          </h2>
          <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>
            Manage and organize your agency's business clients.
          </p>
        </div>

        <button
          onClick={() => {
            setShowForm(!showForm);
            setError("");
            setSuccess("");
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "12px 16px",
            border: "none",
            borderRadius: 9,
            background: "#7044D8",
            color: "#FFFFFF",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {showForm ? <X size={17} /> : <Plus size={17} />}
          {showForm ? "Close form" : "Add New Client"}
        </button>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 15,
          marginBottom: 20,
        }}
      >
        <div style={statCardStyle}>
          <Users size={21} color="#7044D8" />
          <p style={statLabelStyle}>Total Clients</p>
          <strong style={statValueStyle}>
            {loading ? "..." : clients.length}
          </strong>
        </div>

        <div style={statCardStyle}>
          <Building2 size={21} color="#0EA5E9" />
          <p style={statLabelStyle}>Industries Represented</p>
          <strong style={statValueStyle}>
            {new Set(
              clients
                .map((client) => client.industry?.trim().toLowerCase())
                .filter(Boolean)
            ).size}
          </strong>
        </div>
      </section>

      {showForm && (
        <section
          style={{
            background: "#FFFFFF",
            border: "1px solid #E8EDF3",
            borderRadius: 13,
            padding: 22,
            marginBottom: 20,
          }}
        >
          <h3 style={{ fontSize: 15, margin: "0 0 18px" }}>
            Add a New Client
          </h3>

          <form onSubmit={handleCreateClient}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 15,
              }}
            >
              <div>
                <label style={labelStyle}>Business Name *</label>
                <input
                  style={inputStyle}
                  placeholder="Enter business name"
                  value={form.business_name}
                  onChange={(e) =>
                    setForm({ ...form, business_name: e.target.value })
                  }
                  minLength={2}
                  maxLength={200}
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Industry</label>
                <input
                  style={inputStyle}
                  placeholder="e.g. E-commerce"
                  value={form.industry ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, industry: e.target.value })
                  }
                />
              </div>

              <div>
                <label style={labelStyle}>Website</label>
                <input
                  style={inputStyle}
                  type="url"
                  placeholder="https://example.com"
                  value={form.website ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, website: e.target.value })
                  }
                />
              </div>

              <div>
                <label style={labelStyle}>Contact Email</label>
                <input
                  style={inputStyle}
                  type="email"
                  placeholder="contact@example.com"
                  value={form.contact_email ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, contact_email: e.target.value })
                  }
                />
              </div>
            </div>

            <div style={{ marginTop: 15 }}>
              <label style={labelStyle}>Business Description</label>
              <textarea
                style={{
                  ...inputStyle,
                  minHeight: 90,
                  resize: "vertical",
                  fontFamily: "inherit",
                }}
                placeholder="Describe the client's business..."
                value={form.description ?? ""}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              style={{
                marginTop: 17,
                padding: "11px 18px",
                border: "none",
                borderRadius: 8,
                background: "#7044D8",
                color: "#FFFFFF",
                fontSize: 12,
                fontWeight: 700,
                cursor: saving ? "wait" : "pointer",
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? "Saving..." : "Save Client"}
            </button>
          </form>
        </section>
      )}

      {error && (
        <div
          role="alert"
          style={{
            background: "#FEF2F2",
            border: "1px solid #FECACA",
            color: "#B91C1C",
            borderRadius: 9,
            padding: 13,
            marginBottom: 15,
            fontSize: 12,
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          style={{
            background: "#F0FDF4",
            border: "1px solid #BBF7D0",
            color: "#15803D",
            borderRadius: 9,
            padding: 13,
            marginBottom: 15,
            fontSize: 12,
          }}
        >
          {success}
        </div>
      )}

      <section
        style={{
          background: "#FFFFFF",
          border: "1px solid #E8EDF3",
          borderRadius: 13,
          padding: 19,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 19,
          }}
        >
          <div>
            <h3 style={{ fontSize: 14, margin: 0 }}>All Clients</h3>
            <p style={{ color: "#94A3B8", fontSize: 10, margin: "5px 0 0" }}>
              Your registered business clients
            </p>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                border: "1px solid #E2E8F0",
                borderRadius: 8,
                padding: "0 10px",
                minWidth: 180,
              }}
            >
              <Search size={16} color="#94A3B8" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search clients..."
                aria-label="Search clients"
                style={{
                  border: "none",
                  outline: "none",
                  padding: "10px 0",
                  width: "100%",
                  fontSize: 11,
                  background: "transparent",
                }}
              />
            </div>

            <button
              onClick={loadClients}
              title="Refresh clients"
              style={{
                border: "1px solid #E2E8F0",
                background: "#FFFFFF",
                borderRadius: 8,
                padding: "8px 10px",
                color: "#64748B",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {loading ? (
          <p style={{ color: "#94A3B8", fontSize: 13 }}>
            Loading clients...
          </p>
        ) : filteredClients.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 10px" }}>
            <Users size={35} color="#CBD5E1" />
            <h3 style={{ fontSize: 14, margin: "12px 0 6px" }}>
              {search ? "No matching clients found" : "No clients yet"}
            </h3>
            <p style={{ color: "#94A3B8", fontSize: 11 }}>
              {search
                ? "Try a different search term."
                : "Add your first client to get started."}
            </p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              gap: 14,
            }}
          >
            {filteredClients.map((client) => (
              <article
                key={client.id}
                style={{
                  border: "1px solid #E8EDF3",
                  borderRadius: 11,
                  padding: 16,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 11,
                      display: "grid",
                      placeItems: "center",
                      background: "#F1EDFF",
                      color: "#7044D8",
                      flexShrink: 0,
                    }}
                  >
                    <Building2 size={20} />
                  </div>

                  <button
                    onClick={() => handleDeleteClient(client.id)}
                    disabled={deletingId === client.id}
                    title="Delete client"
                    aria-label={`Delete ${client.business_name}`}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#DC2626",
                      cursor: "pointer",
                      padding: 5,
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

                <h3
                  style={{
                    fontSize: 14,
                    margin: "13px 0 5px",
                    overflowWrap: "anywhere",
                  }}
                >
                  {client.business_name}
                </h3>

                <span
                  style={{
                    display: "inline-block",
                    background: "#F1F5F9",
                    color: "#64748B",
                    padding: "5px 8px",
                    borderRadius: 20,
                    fontSize: 10,
                  }}
                >
                  {client.industry || "Industry not specified"}
                </span>

                {client.website && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      color: "#64748B",
                      fontSize: 11,
                      marginTop: 15,
                      overflowWrap: "anywhere",
                    }}
                  >
                    <Globe size={14} />
                    <span>{client.website}</span>
                  </div>
                )}

                {client.contact_email && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      color: "#64748B",
                      fontSize: 11,
                      marginTop: 9,
                      overflowWrap: "anywhere",
                    }}
                  >
                    <Mail size={14} />
                    <span>{client.contact_email}</span>
                  </div>
                )}

                <div
                  style={{
                    borderTop: "1px solid #F1F5F9",
                    marginTop: 15,
                    paddingTop: 11,
                    color: "#94A3B8",
                    fontSize: 10,
                  }}
                >
                  Client ID: #{client.id}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

const statCardStyle: React.CSSProperties = {
  background: "#FFFFFF",
  border: "1px solid #E8EDF3",
  borderRadius: 12,
  padding: 18,
};

const statLabelStyle: React.CSSProperties = {
  color: "#94A3B8",
  fontSize: 11,
  margin: "12px 0 5px",
};

const statValueStyle: React.CSSProperties = {
  fontSize: 26,
  fontWeight: 800,
};
