
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  RefreshCw,
  CalendarClock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Image as ImageIcon,
} from "lucide-react";

import {
  getContents,
  updateContent,
  scheduleInstagramPost,
  type ContentPost,
} from "./services/content";

type CalendarPost = ContentPost;

interface CalendarPageProps {
  token: string;
}

export default function CalendarPage({ token }: CalendarPageProps) {
  const [posts, setPosts] = useState<CalendarPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedPostId, setSelectedPostId] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  async function loadPosts() {
    setLoading(true);
    setError("");

    try {
      const data = await getContents(token);
      setPosts(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load content."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, [token]);

  const drafts = posts.filter(
    (post) =>
      post.status?.toLowerCase() === "draft" &&
      post.platform?.toLowerCase() === "instagram"
  );

  const scheduledPosts = posts
    .filter(
      (post) =>
        post.status?.toLowerCase() === "scheduled" &&
        Boolean(post.scheduled_at)
    )
    .sort(
      (a, b) =>
        new Date(a.scheduled_at!).getTime() -
        new Date(b.scheduled_at!).getTime()
    );

  const publishedPosts = posts.filter(
    (post) => post.status?.toLowerCase() === "published"
  );

  const failedPosts = posts.filter(
    (post) => post.status?.toLowerCase() === "failed"
  );

  async function handleSchedule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const postId = selectedPostId.trim();
    const cleanImageUrl = imageUrl.trim();

    if (!postId) {
      setError("Please select an Instagram draft from the dropdown.");
      return;
    }

    if (!cleanImageUrl) {
      setError("Please enter an Instagram image URL.");
      return;
    }

    if (!scheduledDate) {
      setError("Please select a scheduling date and time.");
      return;
    }

    const selectedDate = new Date(scheduledDate);

    if (Number.isNaN(selectedDate.getTime())) {
      setError("The selected date and time is invalid.");
      return;
    }

    if (selectedDate.getTime() <= Date.now()) {
      setError("Please select a future date and time.");
      return;
    }

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(cleanImageUrl);
    } catch {
      setError("Please enter a valid image URL.");
      return;
    }

    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      setError("The image URL must start with https:// or http://.");
      return;
    }

    const selectedPost = posts.find(
      (post) => String(post.id) === postId
    );

    if (!selectedPost) {
      setError(
        "The selected draft could not be found. Please refresh and select it again."
      );
      return;
    }

    if (
      selectedPost.status?.toLowerCase() !== "draft" ||
      selectedPost.platform?.toLowerCase() !== "instagram"
    ) {
      setError("Please select an Instagram draft that is still a draft.");
      return;
    }

    setSaving(true);

    try {
      await scheduleInstagramPost(token, selectedPost.id, {
        image_url: cleanImageUrl,
        caption: selectedPost.caption || "",
        scheduled_at: selectedDate.toISOString(),
      });

      setSelectedPostId("");
      setScheduledDate("");
      setImageUrl("");

      setSuccess(
        "Your Instagram post has been scheduled successfully."
      );

      await loadPosts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to schedule the post."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCancelSchedule(post: CalendarPost) {
    const confirmed = window.confirm(
      `Cancel the schedule for "${post.title}"?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateContent(token, post.id, {
        status: "draft",
        scheduled_at: null,
      });

      setSuccess("Schedule cancelled. The post is now a draft.");
      await loadPosts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to cancel the schedule."
      );
    } finally {
      setSaving(false);
    }
  }

  const cardStyle: React.CSSProperties = {
    background: "#151F32",
    border: "1px solid #273449",
    borderRadius: 12,
    padding: 20,
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    background: "#0B1424",
    color: "#F8FAFC",
    border: "1px solid #37465E",
    borderRadius: 8,
    padding: 12,
    fontSize: 13,
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: 600,
    marginBottom: 8,
  };

  function formatDate(value: string) {
    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    });
  }

  return (
    <div style={{ maxWidth: 1200, color: "#F8FAFC" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 24,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <CalendarDays size={25} color="#A78BFA" />
            <h2 style={{ margin: 0, fontSize: 23 }}>Content Calendar</h2>
          </div>
          <p style={{ color: "#94A3B8", fontSize: 13 }}>
            Plan and manage your Instagram publishing schedule.
          </p>
        </div>

        <button
          onClick={loadPosts}
          disabled={loading || saving}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "11px 15px",
            border: "1px solid #37465E",
            borderRadius: 8,
            background: "#151F32",
            color: "#E2E8F0",
            cursor: "pointer",
          }}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            padding: 13,
            marginBottom: 16,
            borderRadius: 8,
            background: "rgba(239,68,68,0.12)",
            color: "#FCA5A5",
            fontSize: 13,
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
            gap: 9,
            padding: 13,
            marginBottom: 16,
            borderRadius: 8,
            background: "rgba(34,197,94,0.12)",
            color: "#86EFAC",
            fontSize: 13,
          }}
        >
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))",
          gap: 14,
          marginBottom: 20,
        }}
      >
        {[
          { label: "All Content", value: posts.length, color: "#A78BFA" },
          { label: "Instagram Drafts", value: drafts.length, color: "#FBBF24" },
          {
            label: "Scheduled Posts",
            value: scheduledPosts.length,
            color: "#60A5FA",
          },
          {
            label: "Published",
            value: publishedPosts.length,
            color: "#4ADE80",
          },
          {
            label: "Failed",
            value: failedPosts.length,
            color: "#F87171",
          },
        ].map((item) => (
          <div key={item.label} style={cardStyle}>
            <p style={{ margin: 0, color: "#94A3B8", fontSize: 12 }}>
              {item.label}
            </p>
            <h2
              style={{
                margin: "9px 0 0",
                fontSize: 28,
                color: item.color,
              }}
            >
              {item.value}
            </h2>
          </div>
        ))}
      </div>

      <section style={{ ...cardStyle, marginBottom: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <CalendarClock size={20} color="#A78BFA" />
          <h3 style={{ margin: 0, fontSize: 16 }}>
            Schedule an Instagram Post
          </h3>
        </div>

        <p style={{ color: "#94A3B8", fontSize: 12, lineHeight: 1.6 }}>
          Select an Instagram draft, provide a publicly accessible image URL,
          and choose when it should be published. Times are selected in your
          local timezone and converted before being sent to the server.
        </p>

        <form onSubmit={handleSchedule}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
              gap: 16,
              marginTop: 20,
            }}
          >
            <div>
              <label style={labelStyle}>Select an Instagram draft</label>
              <select
                value={selectedPostId}
                onChange={(event) =>
                  setSelectedPostId(String(event.currentTarget.value))
                }
                style={inputStyle}
              >
                <option value="">Choose saved content</option>
                {drafts.map((post) => (
                  <option key={String(post.id)} value={String(post.id)}>
                    {post.title} — Instagram
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Schedule date and time</label>
              <input
                type="datetime-local"
                value={scheduledDate}
                min={new Date(
                  Date.now() - new Date().getTimezoneOffset() * 60000
                )
                  .toISOString()
                  .slice(0, 16)}
                onChange={(event) =>
                  setScheduledDate(event.currentTarget.value)
                }
                style={inputStyle}
              />
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelStyle}>Instagram image URL</label>
              <input
                type="url"
                value={imageUrl}
                onChange={(event) =>
                  setImageUrl(event.currentTarget.value)
                }
                placeholder="https://example.com/your-image.jpg"
                style={inputStyle}
              />
              <p
                style={{
                  color: "#94A3B8",
                  fontSize: 11,
                  marginTop: 7,
                }}
              >
                The image must be publicly accessible to Instagram's servers.
                A local computer file path will not work.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || loading || drafts.length === 0}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              marginTop: 18,
              padding: "12px 18px",
              border: "none",
              borderRadius: 8,
              background: "#7044D8",
              color: "#FFFFFF",
              fontWeight: 700,
              cursor:
                saving || loading || drafts.length === 0
                  ? "not-allowed"
                  : "pointer",
              opacity: saving || loading || drafts.length === 0 ? 0.6 : 1,
            }}
          >
            <CalendarClock size={16} />
            {saving ? "Please wait..." : "Schedule Instagram Post"}
          </button>
        </form>

        {drafts.length === 0 && !loading && (
          <p style={{ color: "#FBBF24", fontSize: 12, marginTop: 12 }}>
            No Instagram drafts available. Generate and save Instagram content
            in Content Studio first.
          </p>
        )}
      </section>

      <section style={cardStyle}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <Clock size={20} color="#60A5FA" />
          <h3 style={{ margin: 0, fontSize: 16 }}>Scheduled Posts</h3>
        </div>

        <p style={{ color: "#94A3B8", fontSize: 12 }}>
          Your upcoming scheduled content.
        </p>

        {loading ? (
          <p style={{ color: "#A78BFA", fontSize: 13 }}>
            Loading your calendar...
          </p>
        ) : scheduledPosts.length === 0 ? (
          <div
            style={{
              padding: 30,
              marginTop: 15,
              textAlign: "center",
              background: "#0B1424",
              borderRadius: 9,
              color: "#94A3B8",
            }}
          >
            <CalendarDays size={35} />
            <h3 style={{ color: "#E2E8F0", fontSize: 15 }}>
              No scheduled posts yet
            </h3>
            <p style={{ fontSize: 12 }}>
              Schedule an Instagram draft above to see it here.
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 13, marginTop: 18 }}>
            {scheduledPosts.map((post) => (
              <article
                key={post.id}
                style={{
                  background: "#0B1424",
                  border: "1px solid #29364B",
                  borderRadius: 10,
                  padding: 16,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <span
                      style={{
                        color: "#C4B5FD",
                        fontSize: 11,
                        background: "rgba(112,68,216,0.18)",
                        padding: "5px 8px",
                        borderRadius: 6,
                      }}
                    >
                      {post.platform}
                    </span>

                    <h4 style={{ fontSize: 14, margin: "12px 0 7px" }}>
                      {post.title}
                    </h4>

                    <p style={{ color: "#94A3B8", fontSize: 11 }}>
                      {post.content_type.toUpperCase()} · ID {post.id}
                    </p>

                    <p
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                        color: "#60A5FA",
                        fontSize: 12,
                      }}
                    >
                      <Clock size={15} />
                      {formatDate(post.scheduled_at!)} IST
                    </p>

                    {post.image_url && (
                      <p
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 7,
                          color: "#94A3B8",
                          fontSize: 11,
                          overflowWrap: "anywhere",
                        }}
                      >
                        <ImageIcon size={14} />
                        Image attached
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => handleCancelSchedule(post)}
                    disabled={saving}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      padding: "9px 12px",
                      background: "rgba(127,29,29,0.16)",
                      border: "1px solid #7F1D1D",
                      borderRadius: 8,
                      color: "#FCA5A5",
                      cursor: "pointer",
                      fontSize: 11,
                    }}
                  >
                    <XCircle size={14} />
                    Cancel Schedule
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <p style={{ color: "#94A3B8", fontSize: 11, marginTop: 15 }}>
        Automatic publishing depends on the backend scheduler running and
        valid Instagram credentials. Keep the backend running while testing.
      </p>
    </div>
  );
}
