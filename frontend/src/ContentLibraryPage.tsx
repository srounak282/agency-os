
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  Search,
  RefreshCw,
  FileText,
  Edit3,
  Trash2,
  Save,
  X,
  Filter,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

import {
  getContents,
  updateContent,
  deleteContent,
  type ContentPost,
  type ContentStatus,
  type ContentType,
} from "./services/content";

interface ContentLibraryPageProps {
  token: string;
}

const statusOptions: ContentStatus[] = [
  "draft",
  "scheduled",
  "publishing",
  "published",
  "failed",
];

const editableStatusOptions: ContentStatus[] = [
  "draft",
  "scheduled",
  "published",
];

const platformOptions = [
  "All Platforms",
  "Instagram",
  "Facebook",
  "LinkedIn",
  "YouTube",
];

const statusColors: Record<ContentStatus, string> = {
  draft: "#FBBF24",
  scheduled: "#60A5FA",
  publishing: "#A78BFA",
  published: "#4ADE80",
  failed: "#F87171",
};

export default function ContentLibraryPage({
  token,
}: ContentLibraryPageProps) {
  const [contents, setContents] = useState<ContentPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [selectedPlatform, setSelectedPlatform] =
    useState("All Platforms");
  const [selectedStatus, setSelectedStatus] =
    useState("All Statuses");

  const [editingPost, setEditingPost] =
    useState<ContentPost | null>(null);

  const [editTitle, setEditTitle] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editPlatform, setEditPlatform] = useState("Instagram");
  const [editContentType, setEditContentType] =
    useState<ContentType>("post");
  const [editStatus, setEditStatus] =
    useState<ContentStatus>("draft");

  async function loadContents() {
    setLoading(true);
    setError("");

    try {
      const data = await getContents(token);
      setContents(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load saved content."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContents();
  }, [token]);

  const filteredContents = useMemo(() => {
    return contents.filter((post) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        post.title.toLowerCase().includes(searchText) ||
        (post.topic || "").toLowerCase().includes(searchText) ||
        (post.caption || "").toLowerCase().includes(searchText);

      const matchesPlatform =
        selectedPlatform === "All Platforms" ||
        post.platform.toLowerCase() === selectedPlatform.toLowerCase();

      const matchesStatus =
        selectedStatus === "All Statuses" ||
        post.status.toLowerCase() === selectedStatus.toLowerCase();

      return matchesSearch && matchesPlatform && matchesStatus;
    });
  }, [contents, search, selectedPlatform, selectedStatus]);

  function startEditing(post: ContentPost) {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditCaption(post.caption || "");
    setEditPlatform(post.platform);
    setEditContentType(post.content_type);

    // Internal scheduler states cannot be manually selected in the editor.
    setEditStatus(
      post.status === "publishing" || post.status === "failed"
        ? "draft"
        : post.status
    );

    setError("");
    setSuccess("");
  }

  function cancelEditing() {
    setEditingPost(null);
  }

  async function handleUpdate() {
    if (!editingPost) return;

    if (!editTitle.trim()) {
      setError("Please enter a title.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updated = await updateContent(token, editingPost.id, {
        title: editTitle.trim(),
        caption: editCaption,
        platform: editPlatform,
        content_type: editContentType,
        status: editStatus,
      });

      setContents((previous) =>
        previous.map((post) =>
          post.id === updated.id ? updated : post
        )
      );

      setEditingPost(null);
      setSuccess("Content updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update content."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(post: ContentPost) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${post.title}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await deleteContent(token, post.id);

      setContents((previous) =>
        previous.filter((item) => item.id !== post.id)
      );

      setSuccess("Content deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete content."
      );
    }
  }

  const cardStyle: CSSProperties = {
    background: "#151F32",
    border: "1px solid #26344A",
    borderRadius: "13px",
    padding: "19px",
  };

  const inputStyle: CSSProperties = {
    width: "100%",
    padding: "11px 13px",
    background: "#0B1424",
    border: "1px solid #29364B",
    borderRadius: "8px",
    color: "#F1F5F9",
    fontSize: "13px",
    outline: "none",
    boxSizing: "border-box",
  };

  const labelStyle: CSSProperties = {
    display: "block",
    fontSize: "12px",
    color: "#CBD5E1",
    fontWeight: 600,
    marginBottom: "8px",
  };

  return (
    <div style={{ color: "#F1F5F9", maxWidth: "1200px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "15px",
          marginBottom: "24px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <FileText size={25} color="#A78BFA" />
            <h2 style={{ fontSize: "23px", margin: 0 }}>
              Content Library
            </h2>
          </div>

          <p style={{ color: "#94A3B8", fontSize: "13px" }}>
            Manage all your saved social media content in one place.
          </p>
        </div>

        <button
          onClick={loadContents}
          disabled={loading}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "11px 15px",
            border: "1px solid #37465E",
            borderRadius: "8px",
            background: "#151F32",
            color: "#E2E8F0",
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))",
          gap: "14px",
          marginBottom: "22px",
        }}
      >
        {[
          {
            label: "Total Content",
            value: contents.length,
            color: "#A78BFA",
          },
          {
            label: "Drafts",
            value: contents.filter((p) => p.status === "draft").length,
            color: "#FBBF24",
          },
          {
            label: "Scheduled",
            value: contents.filter((p) => p.status === "scheduled").length,
            color: "#60A5FA",
          },
          {
            label: "Publishing",
            value: contents.filter((p) => p.status === "publishing").length,
            color: "#A78BFA",
          },
          {
            label: "Published",
            value: contents.filter((p) => p.status === "published").length,
            color: "#4ADE80",
          },
          {
            label: "Failed",
            value: contents.filter((p) => p.status === "failed").length,
            color: "#F87171",
          },
        ].map((metric) => (
          <div key={metric.label} style={cardStyle}>
            <p style={{ color: "#94A3B8", fontSize: "12px", margin: 0 }}>
              {metric.label}
            </p>
            <h2
              style={{
                fontSize: "27px",
                color: metric.color,
                margin: "9px 0 0",
              }}
            >
              {metric.value}
            </h2>
          </div>
        ))}
      </div>

      <section style={{ ...cardStyle, marginBottom: "20px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
            gap: "12px",
          }}
        >
          <div style={{ position: "relative" }}>
            <Search
              size={16}
              color="#94A3B8"
              style={{
                position: "absolute",
                left: "12px",
                top: "13px",
              }}
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search content..."
              style={{ ...inputStyle, paddingLeft: "38px" }}
            />
          </div>

          <div style={{ position: "relative" }}>
            <Filter
              size={15}
              color="#94A3B8"
              style={{
                position: "absolute",
                left: "12px",
                top: "13px",
              }}
            />
            <select
              value={selectedPlatform}
              onChange={(event) => setSelectedPlatform(event.target.value)}
              style={{ ...inputStyle, paddingLeft: "36px" }}
            >
              {platformOptions.map((platform) => (
                <option key={platform} value={platform}>
                  {platform}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(event.target.value)}
            style={inputStyle}
          >
            <option value="All Statuses">All Statuses</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "9px",
            background: "rgba(239,68,68,0.10)",
            color: "#FCA5A5",
            padding: "13px",
            borderRadius: "9px",
            marginBottom: "16px",
            fontSize: "13px",
          }}
        >
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "9px",
            background: "rgba(34,197,94,0.10)",
            color: "#86EFAC",
            padding: "13px",
            borderRadius: "9px",
            marginBottom: "16px",
            fontSize: "13px",
          }}
        >
          <CheckCircle size={17} />
          {success}
        </div>
      )}

      {loading ? (
        <div
          style={{
            ...cardStyle,
            minHeight: "220px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "12px",
            color: "#A78BFA",
          }}
        >
          <Loader2 size={30} />
          Loading your saved content...
        </div>
      ) : filteredContents.length === 0 ? (
        <div
          style={{
            ...cardStyle,
            minHeight: "220px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            color: "#94A3B8",
          }}
        >
          <FileText size={40} />
          <h3 style={{ color: "#E2E8F0" }}>
            {contents.length === 0
              ? "No saved content yet"
              : "No matching content found"}
          </h3>
          <p style={{ fontSize: "13px" }}>
            {contents.length === 0
              ? "Generate content in the AI Content Studio to see it here."
              : "Try changing your search or filters."}
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))",
            gap: "16px",
          }}
        >
          {filteredContents.map((post) => (
            <article
              key={post.id}
              style={{
                ...cardStyle,
                display: "flex",
                flexDirection: "column",
                minWidth: 0,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "14px",
                }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    color: "#C4B5FD",
                    background: "rgba(112,68,216,0.16)",
                    padding: "6px 9px",
                    borderRadius: "6px",
                  }}
                >
                  {post.platform}
                </span>

                <span
                  style={{
                    color: statusColors[post.status],
                    background: "#0B1424",
                    padding: "6px 9px",
                    borderRadius: "6px",
                    fontSize: "10px",
                    textTransform: "uppercase",
                  }}
                >
                  {post.status}
                </span>
              </div>

              <h3
                style={{
                  fontSize: "15px",
                  margin: "0 0 8px",
                  overflowWrap: "anywhere",
                }}
              >
                {post.title}
              </h3>

              <p
                style={{
                  color: "#94A3B8",
                  fontSize: "11px",
                  margin: "0 0 12px",
                }}
              >
                {post.content_type.toUpperCase()} · Content ID: {post.id}
                {post.generated_by_ai ? " · AI Generated" : ""}
              </p>

              {post.topic && (
                <p style={{ color: "#A78BFA", fontSize: "12px" }}>
                  Topic: {post.topic}
                </p>
              )}

              <div
                style={{
                  color: "#CBD5E1",
                  background: "#0B1424",
                  border: "1px solid #29364B",
                  borderRadius: "9px",
                  padding: "13px",
                  fontSize: "12px",
                  lineHeight: 1.7,
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  maxHeight: "190px",
                  overflowY: "auto",
                  marginBottom: "16px",
                  flex: 1,
                }}
              >
                {post.caption || "No caption available."}
              </div>

              {post.scheduled_at && (
                <p style={{ color: "#60A5FA", fontSize: "11px" }}>
                  Scheduled:{" "}
                  {new Date(post.scheduled_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  IST
                </p>
              )}

              {post.published_at && (
                <p style={{ color: "#4ADE80", fontSize: "11px" }}>
                  Published:{" "}
                  {new Date(post.published_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  IST
                </p>
              )}

              {post.publish_error && (
                <p
                  style={{
                    color: "#F87171",
                    fontSize: "11px",
                    overflowWrap: "anywhere",
                  }}
                >
                  Publishing error: {post.publish_error}
                </p>
              )}

              <div style={{ display: "flex", gap: "9px" }}>
                <button
                  onClick={() => startEditing(post)}
                  style={{
                    flex: 1,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "7px",
                    padding: "10px",
                    border: "1px solid #37465E",
                    borderRadius: "8px",
                    background: "#202C40",
                    color: "#E2E8F0",
                    cursor: "pointer",
                    fontSize: "12px",
                  }}
                >
                  <Edit3 size={14} />
                  Edit
                </button>

                <button
                  onClick={() => handleDelete(post)}
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "7px",
                    padding: "10px 13px",
                    border: "1px solid #7F1D1D",
                    borderRadius: "8px",
                    background: "rgba(127,29,29,0.16)",
                    color: "#FCA5A5",
                    cursor: "pointer",
                    fontSize: "12px",
                  }}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editingPost && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "18px",
            overflowY: "auto",
          }}
        >
          <div
            style={{
              ...cardStyle,
              width: "100%",
              maxWidth: "600px",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "22px",
              }}
            >
              <h2 style={{ fontSize: "18px", margin: 0 }}>
                Edit Content
              </h2>

              <button
                onClick={cancelEditing}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#94A3B8",
                  cursor: "pointer",
                }}
              >
                <X size={21} />
              </button>
            </div>

            <div style={{ marginBottom: "17px" }}>
              <label style={labelStyle}>Content title</label>
              <input
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ marginBottom: "17px" }}>
              <label style={labelStyle}>Caption</label>
              <textarea
                rows={9}
                value={editCaption}
                onChange={(event) => setEditCaption(event.target.value)}
                style={{
                  ...inputStyle,
                  resize: "vertical",
                  fontFamily: "inherit",
                  lineHeight: 1.7,
                }}
              />
            </div>

            <div style={{ marginBottom: "17px" }}>
              <label style={labelStyle}>Platform</label>
              <select
                value={editPlatform}
                onChange={(event) => setEditPlatform(event.target.value)}
                style={inputStyle}
              >
                {platformOptions
                  .filter((item) => item !== "All Platforms")
                  .map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
              </select>
            </div>

            <div style={{ marginBottom: "17px" }}>
              <label style={labelStyle}>Content type</label>
              <select
                value={editContentType}
                onChange={(event) =>
                  setEditContentType(event.target.value as ContentType)
                }
                style={inputStyle}
              >
                {["post", "reel", "story", "carousel", "video"].map(
                  (item) => (
                    <option key={item} value={item}>
                      {item.charAt(0).toUpperCase() + item.slice(1)}
                    </option>
                  )
                )}
              </select>
            </div>

            <div style={{ marginBottom: "22px" }}>
              <label style={labelStyle}>Status</label>
              <select
                value={editStatus}
                onChange={(event) =>
                  setEditStatus(event.target.value as ContentStatus)
                }
                style={inputStyle}
              >
                {editableStatusOptions.map((item) => (
                  <option key={item} value={item}>
                    {item.charAt(0).toUpperCase() + item.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={cancelEditing}
                disabled={saving}
                style={{
                  flex: 1,
                  padding: "12px",
                  border: "1px solid #37465E",
                  borderRadius: "8px",
                  background: "#202C40",
                  color: "#E2E8F0",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleUpdate}
                disabled={saving}
                style={{
                  flex: 1,
                  padding: "12px",
                  border: "none",
                  borderRadius: "8px",
                  background: "#7044D8",
                  color: "#FFFFFF",
                  cursor: saving ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                {saving ? (
                  <Loader2 size={16} />
                ) : (
                  <Save size={16} />
                )}
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
