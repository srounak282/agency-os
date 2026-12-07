
import { useEffect, useState } from "react";
import {
  Plus,
  RefreshCw,
  Trash2,
  Megaphone,
  CalendarDays,
  Wallet,
  X,
  Pencil,
  Save,
} from "lucide-react";

import {
  getCampaigns,
  createCampaign,
  updateCampaign,
  updateCampaignStatus,
  deleteCampaign,
} from "./services/campaigns";

import type {
  Campaign,
  CampaignCreate,
  CampaignStatus,
  CampaignUpdate,
} from "./services/campaigns";

import { getClients } from "./services/clients";
import type { Client } from "./services/clients";

interface CampaignsPageProps {
  token: string;
}

interface CampaignForm {
  campaign_name: string;
  platform: string;
  objective: string;
  budget: string;
  client_id: string;
  start_date: string;
  end_date: string;
}

const initialForm: CampaignForm = {
  campaign_name: "",
  platform: "Instagram",
  objective: "",
  budget: "0",
  client_id: "",
  start_date: "",
  end_date: "",
};

const statuses: CampaignStatus[] = [
  "draft",
  "active",
  "paused",
  "completed",
];

export default function CampaignsPage({
  token,
}: CampaignsPageProps) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState<CampaignForm>(initialForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(
    null
  );

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [campaignData, clientData] = await Promise.all([
        getCampaigns(token),
        getClients(token),
      ]);

      setCampaigns(campaignData);
      setClients(clientData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load campaign data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [token]);

  function handleInputChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openCreateForm() {
    setEditingCampaign(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(campaign: Campaign) {
    setEditingCampaign(campaign);

    setForm({
      campaign_name: campaign.campaign_name,
      platform: campaign.platform,
      objective: campaign.objective || "",
      budget: String(campaign.budget ?? 0),
      client_id: String(campaign.client_id),
      start_date: "",
      end_date: "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingCampaign(null);
    setForm(initialForm);
  }

  async function handleSubmitCampaign(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.client_id) {
      setError("Please select a client.");
      return;
    }

    if (
      form.start_date &&
      form.end_date &&
      form.end_date < form.start_date
    ) {
      setError("End date cannot be before the start date.");
      return;
    }

    if (!Number.isFinite(Number(form.budget)) || Number(form.budget) < 0) {
      setError("Please enter a valid campaign budget.");
      return;
    }

    setSaving(true);

    try {
      if (editingCampaign) {
        const campaignData: CampaignUpdate = {
          campaign_name: form.campaign_name.trim(),
          platform: form.platform,
          objective: form.objective.trim() || null,
          budget: Number(form.budget),
          client_id: Number(form.client_id),
        };

        if (form.start_date) {
          campaignData.start_date = `${form.start_date}T00:00:00`;
        }

        if (form.end_date) {
          campaignData.end_date = `${form.end_date}T23:59:59`;
        }

        await updateCampaign(
          token,
          editingCampaign.id,
          campaignData
        );

        setSuccess("Campaign updated successfully!");
      } else {
        const campaignData: CampaignCreate = {
          campaign_name: form.campaign_name.trim(),
          platform: form.platform,
          objective: form.objective.trim() || undefined,
          budget: Number(form.budget),
          client_id: Number(form.client_id),
          start_date: form.start_date
            ? `${form.start_date}T00:00:00`
            : undefined,
          end_date: form.end_date
            ? `${form.end_date}T23:59:59`
            : undefined,
        };

        await createCampaign(token, campaignData);

        setSuccess("Campaign created successfully!");
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save campaign."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(
    campaignId: number,
    status: CampaignStatus
  ) {
    setError("");
    setSuccess("");
    setUpdatingStatus(campaignId);

    try {
      await updateCampaignStatus(token, campaignId, status);

      setCampaigns((previous) =>
        previous.map((campaign) =>
          campaign.id === campaignId
            ? { ...campaign, status }
            : campaign
        )
      );

      setSuccess("Campaign status updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update campaign status."
      );
    } finally {
      setUpdatingStatus(null);
    }
  }

  async function handleDeleteCampaign(campaignId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this campaign?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingId(campaignId);

    try {
      await deleteCampaign(token, campaignId);

      setCampaigns((previous) =>
        previous.filter((campaign) => campaign.id !== campaignId)
      );

      setSuccess("Campaign deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete campaign."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function getPlatformIcon(_platform: string) {
    return Megaphone;
  }

  function getStatusStyle(status: string): React.CSSProperties {
    switch (status.toLowerCase()) {
      case "active":
        return {
          background: "#123524",
          color: "#86EFAC",
        };

      case "paused":
        return {
          background: "#3A2B16",
          color: "#FCD34D",
        };

      case "completed":
        return {
          background: "#172F50",
          color: "#93C5FD",
        };

      default:
        return {
          background: "#202C40",
          color: "#CBD5E1",
        };
    }
  }

  const totalBudget = campaigns.reduce(
    (total, campaign) => total + Number(campaign.budget || 0),
    0
  );

  const activeCampaigns = campaigns.filter(
    (campaign) => campaign.status.toLowerCase() === "active"
  ).length;

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "11px 12px",
    border: "1px solid #334155",
    borderRadius: "8px",
    fontSize: "14px",
    outline: "none",
    boxSizing: "border-box",
    background: "#111827",
    color: "#F8FAFC",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    marginBottom: "7px",
    fontSize: "13px",
    fontWeight: 600,
    color: "#CBD5E1",
  };

  return (
    <div
      style={{
        padding: "28px",
        color: "#F8FAFC",
        fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "26px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "27px" }}>
            Campaign Management
          </h1>
          <p style={{ color: "#94A3B8", marginTop: "8px" }}>
            Create, manage and monitor your marketing campaigns.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={loadData}
            disabled={loading}
            style={{
              padding: "11px 14px",
              border: "1px solid #334155",
              borderRadius: "8px",
              background: "#151F32",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "7px",
            }}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={openCreateForm}
            style={{
              padding: "11px 16px",
              border: "none",
              borderRadius: "8px",
              background: "#7044D8",
              color: "#151F32",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Plus size={17} />
            New Campaign
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: "#3A1720",
            color: "#FCA5A5",
            padding: "12px 15px",
            borderRadius: "8px",
            marginBottom: "16px",
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            background: "#123524",
            color: "#86EFAC",
            padding: "12px 15px",
            borderRadius: "8px",
            marginBottom: "16px",
          }}
        >
          {success}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "16px",
          marginBottom: "25px",
        }}
      >
        {[
          {
            label: "Total Campaigns",
            value: campaigns.length,
            icon: Megaphone,
          },
          {
            label: "Active Campaigns",
            value: activeCampaigns,
            icon: CalendarDays,
          },
          {
            label: "Total Budget",
            value: `₹${totalBudget.toLocaleString("en-IN")}`,
            icon: Wallet,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              style={{
                background: "#151F32",
                border: "1px solid #273449",
                borderRadius: "12px",
                padding: "20px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ color: "#94A3B8", fontSize: "13px" }}>
                  {item.label}
                </span>
                <Icon size={19} color="#7044D8" />
              </div>

              <h2 style={{ margin: "13px 0 0", fontSize: "25px" }}>
                {item.value}
              </h2>
            </div>
          );
        })}
      </div>

      <div
        style={{
          background: "#151F32",
          border: "1px solid #273449",
          borderRadius: "12px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "19px 20px",
            borderBottom: "1px solid #273449",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "17px" }}>
            All Campaigns
          </h2>
          <p style={{ color: "#94A3B8", fontSize: "13px", marginBottom: 0 }}>
            Campaign records connected to your account.
          </p>
        </div>

        {loading ? (
          <div
            style={{
              padding: "45px",
              textAlign: "center",
              color: "#94A3B8",
            }}
          >
            Loading campaigns...
          </div>
        ) : campaigns.length === 0 ? (
          <div style={{ padding: "55px 20px", textAlign: "center" }}>
            <Megaphone size={35} color="#64748B" />
            <h3>No campaigns yet</h3>
            <p style={{ color: "#94A3B8" }}>
              Create your first campaign to get started.
            </p>
            <button
              onClick={openCreateForm}
              style={{
                padding: "10px 15px",
                background: "#7044D8",
                color: "#151F32",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              Create Campaign
            </button>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "850px",
                textAlign: "left",
              }}
            >
              <thead>
                <tr style={{ background: "#111827", color: "#94A3B8" }}>
                  {[
                    "Campaign",
                    "Platform",
                    "Budget",
                    "Status",
                    "Client ID",
                    "Actions",
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: "14px 16px",
                        fontSize: "12px",
                        fontWeight: 600,
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {campaigns.map((campaign) => {
                  const PlatformIcon = getPlatformIcon(campaign.platform);

                  return (
                    <tr
                      key={campaign.id}
                      style={{ borderTop: "1px solid #273449" }}
                    >
                      <td style={{ padding: "16px", fontWeight: 600 }}>
                        {campaign.campaign_name}
                      </td>

                      <td style={{ padding: "16px" }}>
                        <span
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <PlatformIcon size={17} />
                          {campaign.platform}
                        </span>
                      </td>

                      <td style={{ padding: "16px" }}>
                        ₹{Number(campaign.budget).toLocaleString("en-IN")}
                      </td>

                      <td style={{ padding: "16px" }}>
                        <select
                          value={campaign.status.toLowerCase()}
                          disabled={updatingStatus === campaign.id}
                          onChange={(event) =>
                            handleStatusChange(
                              campaign.id,
                              event.target.value as CampaignStatus
                            )
                          }
                          style={{
                            ...getStatusStyle(campaign.status),
                            border: "none",
                            borderRadius: "20px",
                            padding: "7px 10px",
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                            opacity:
                              updatingStatus === campaign.id ? 0.6 : 1,
                          }}
                        >
                          {statuses.map((status) => (
                            <option key={status} value={status}>
                              {status.charAt(0).toUpperCase() +
                                status.slice(1)}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td style={{ padding: "16px" }}>
                        #{campaign.client_id}
                      </td>

                      <td style={{ padding: "16px" }}>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            onClick={() => openEditForm(campaign)}
                            title="Edit campaign"
                            style={{
                              background: "#292044",
                              color: "#7044D8",
                              border: "none",
                              padding: "8px",
                              borderRadius: "7px",
                              cursor: "pointer",
                            }}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            onClick={() => handleDeleteCampaign(campaign.id)}
                            disabled={deletingId === campaign.id}
                            title="Delete campaign"
                            style={{
                              background: "#3A1720",
                              color: "#d04444",
                              border: "none",
                              padding: "8px",
                              borderRadius: "7px",
                              cursor: "pointer",
                              opacity:
                                deletingId === campaign.id ? 0.5 : 1,
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "18px",
            overflowY: "auto",
          }}
        >
          <div
            style={{
              background: "#151F32",
              width: "100%",
              maxWidth: "570px",
              borderRadius: "14px",
              padding: "25px",
              margin: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <div>
                <h2 style={{ margin: 0 }}>
                  {editingCampaign ? "Edit Campaign" : "Create Campaign"}
                </h2>
                <p style={{ color: "#94A3B8", fontSize: "13px" }}>
                  {editingCampaign
                    ? "Update your campaign details below."
                    : "Enter your campaign details below."}
                </p>
              </div>

              <button
                onClick={closeForm}
                style={{
                  border: "none",
                  background: "#202C40",
                  borderRadius: "7px",
                  padding: "7px",
                  cursor: "pointer",
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitCampaign}
              style={{ display: "grid", gap: "15px" }}
            >
              <div>
                <label style={labelStyle}>Campaign Name *</label>
                <input
                  name="campaign_name"
                  value={form.campaign_name}
                  onChange={handleInputChange}
                  placeholder="e.g. Winter Product Launch"
                  minLength={2}
                  maxLength={200}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Client *</label>
                <select
                  name="client_id"
                  value={form.client_id}
                  onChange={handleInputChange}
                  required
                  style={inputStyle}
                >
                  <option value="">Select a client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.business_name}
                    </option>
                  ))}
                </select>

                {clients.length === 0 && (
                  <p style={{ color: "#c27821", fontSize: "12px" }}>
                    Create a client first before creating a campaign.
                  </p>
                )}
              </div>

              <div>
                <label style={labelStyle}>Social Media Platform *</label>
                <select
                  name="platform"
                  value={form.platform}
                  onChange={handleInputChange}
                  required
                  style={inputStyle}
                >
                  <option value="Instagram">Instagram</option>
                  <option value="Facebook">Facebook</option>
                  <option value="LinkedIn">LinkedIn</option>
                  <option value="YouTube">YouTube</option>
                  <option value="X">X (Twitter)</option>
                  <option value="TikTok">TikTok</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Campaign Objective</label>
                <textarea
                  name="objective"
                  value={form.objective}
                  onChange={handleInputChange}
                  placeholder="Describe what this campaign aims to achieve..."
                  rows={3}
                  style={{ ...inputStyle, resize: "vertical" }}
                />
              </div>

              <div>
                <label style={labelStyle}>Campaign Budget (₹) *</label>
                <input
                  type="number"
                  name="budget"
                  value={form.budget}
                  onChange={handleInputChange}
                  min="0"
                  step="0.01"
                  required
                  style={inputStyle}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                }}
              >
                <div>
                  <label style={labelStyle}>Start Date</label>
                  <input
                    type="date"
                    name="start_date"
                    value={form.start_date}
                    onChange={handleInputChange}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>End Date</label>
                  <input
                    type="date"
                    name="end_date"
                    value={form.end_date}
                    onChange={handleInputChange}
                    min={form.start_date || undefined}
                    style={inputStyle}
                  />
                </div>
              </div>

              {editingCampaign && (
                <p style={{ color: "#94A3B8", fontSize: "12px", margin: 0 }}>
                  Leave the date fields empty to keep the campaign's
                  existing dates unchanged.
                </p>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "8px",
                }}
              >
                <button
                  type="button"
                  onClick={closeForm}
                  style={{
                    padding: "11px 17px",
                    border: "1px solid #334155",
                    background: "#151F32",
                    borderRadius: "8px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || clients.length === 0}
                  style={{
                    padding: "11px 18px",
                    border: "none",
                    background: "#7044D8",
                    color: "#151F32",
                    borderRadius: "8px",
                    cursor: saving ? "not-allowed" : "pointer",
                    opacity: saving || clients.length === 0 ? 0.6 : 1,
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  {editingCampaign ? <Save size={16} /> : <Plus size={16} />}
                  {saving
                    ? "Saving..."
                    : editingCampaign
                      ? "Save Changes"
                      : "Create Campaign"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
