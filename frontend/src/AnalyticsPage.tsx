
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Users,
  Megaphone,
  FileText,
  Calendar,
  TrendingUp,
  Globe,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  AlertCircle,
} from "lucide-react";

import { getClients, type Client } from "./services/clients";
import { getCampaigns, type Campaign } from "./services/campaigns";
import { getContents, type ContentPost } from "./services/content";

interface AnalyticsPageProps {
  token: string;
}

type ExtendedContentPost = ContentPost & {
  scheduled_at?: string | null;
  published_at?: string | null;
  instagram_media_id?: string | null;
  publish_error?: string | null;
};

const colors = {
  purple: "#A78BFA",
  blue: "#38BDF8",
  green: "#34D399",
  yellow: "#FBBF24",
  red: "#F87171",
  pink: "#E879F9",
  muted: "#94A3B8",
  border: "#273449",
  panel: "#151F32",
};

export default function AnalyticsPage({ token }: AnalyticsPageProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [contents, setContents] = useState<ExtendedContentPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [clientData, campaignData, contentData] = await Promise.all([
        getClients(token),
        getCampaigns(token),
        getContents(token),
      ]);

      setClients(clientData);
      setCampaigns(campaignData);
      setContents(contentData as ExtendedContentPost[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load analytics data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const countStatus = (
    items: { status: string }[],
    status: string
  ) =>
    items.filter(
      (item) => item.status?.toLowerCase() === status.toLowerCase()
    ).length;

  const draftCount = countStatus(contents, "draft");
  const scheduledCount = countStatus(contents, "scheduled");
  const publishingCount = countStatus(contents, "publishing");
  const publishedCount = countStatus(contents, "published");
  const failedCount = countStatus(contents, "failed");

  const activeCampaigns = countStatus(campaigns, "active");
  const completedCampaigns = countStatus(campaigns, "completed");
  const otherCampaigns =
    campaigns.length - activeCampaigns - completedCampaigns;

  const publishingAttempts = publishedCount + failedCount;
  const successRate = publishingAttempts
    ? Math.round((publishedCount / publishingAttempts) * 100)
    : 0;

  const platformCounts = useMemo(() => {
    const platforms = [
      { name: "Instagram", color: colors.pink },
      { name: "Facebook", color: colors.blue },
      { name: "YouTube", color: colors.red },
      { name: "LinkedIn", color: "#38BDF8" },
    ];

    return platforms.map((platform) => ({
      ...platform,
      count: contents.filter(
        (item) =>
          item.platform?.toLowerCase() === platform.name.toLowerCase()
      ).length,
    }));
  }, [contents]);

  const maxPlatformCount = Math.max(
    1,
    ...platformCounts.map((item) => item.count)
  );

  const stats = [
    {
      title: "Total Clients",
      value: clients.length,
      icon: Users,
      color: colors.purple,
    },
    {
      title: "Total Campaigns",
      value: campaigns.length,
      icon: Megaphone,
      color: colors.blue,
    },
    {
      title: "Total Content",
      value: contents.length,
      icon: FileText,
      color: colors.yellow,
    },
    {
      title: "Scheduled Posts",
      value: scheduledCount,
      icon: Calendar,
      color: colors.green,
    },
    {
      title: "Published Posts",
      value: publishedCount,
      icon: CheckCircle2,
      color: colors.green,
    },
    {
      title: "Failed Posts",
      value: failedCount,
      icon: XCircle,
      color: colors.red,
    },
  ];

  const contentStatuses = [
    { label: "Draft", value: draftCount, color: colors.yellow },
    { label: "Scheduled", value: scheduledCount, color: colors.blue },
    { label: "Publishing", value: publishingCount, color: colors.purple },
    { label: "Published", value: publishedCount, color: colors.green },
    { label: "Failed", value: failedCount, color: colors.red },
  ];

  const recentContents = [...contents]
    .sort((a, b) => Number(b.id) - Number(a.id))
    .slice(0, 8);

  const formatDate = (date?: string | null) => {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    });
  };

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "published":
        return colors.green;
      case "scheduled":
        return colors.blue;
      case "publishing":
        return colors.purple;
      case "failed":
        return colors.red;
      default:
        return colors.yellow;
    }
  };

  if (loading) {
    return (
      <div style={styles.panel}>
        <div style={styles.loading}>
          <RefreshCw size={22} />
          <p>Loading your analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.heading}>
        <div>
          <div style={styles.eyebrow}>
            <Activity size={15} />
            PERFORMANCE INSIGHTS
          </div>
          <h2 style={styles.title}>Analytics Overview</h2>
          <p style={styles.subtitle}>
            Understand your agency's activity using your saved database records.
          </p>
        </div>

        <button
          style={styles.refreshButton}
          onClick={() => void loadAnalytics(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={15}
            style={{
              animation: refreshing ? "spin 1s linear infinite" : "none",
            }}
          />
          {refreshing ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {error && (
        <div style={styles.error}>
          <AlertCircle size={17} />
          <span>{error}</span>
          <button
            style={styles.retryButton}
            onClick={() => void loadAnalytics(true)}
          >
            Try again
          </button>
        </div>
      )}

      <section style={styles.statsGrid}>
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article key={stat.title} style={styles.statCard}>
              <div style={styles.statTop}>
                <span style={styles.statLabel}>{stat.title}</span>
                <div
                  style={{
                    ...styles.statIcon,
                    color: stat.color,
                    background: `${stat.color}18`,
                  }}
                >
                  <Icon size={20} />
                </div>
              </div>
              <div style={styles.statValue}>{stat.value}</div>
              <div style={styles.statNote}>Live database records</div>
            </article>
          );
        })}
      </section>

      <section style={styles.twoColumn}>
        <article style={styles.panel}>
          <h3 style={styles.panelTitle}>Publishing Performance</h3>
          <p style={styles.panelSubtitle}>
            Results from completed publishing attempts
          </p>

          <div style={styles.successRate}>
            <div>
              <div style={styles.successValue}>{successRate}%</div>
              <div style={styles.panelSubtitle}>
                Publishing success rate
              </div>
            </div>
            <div style={styles.successIcon}>
              <TrendingUp size={27} color={colors.green} />
            </div>
          </div>

          <div style={styles.performanceGrid}>
            <div style={styles.performanceItem}>
              <CheckCircle2 size={18} color={colors.green} />
              <strong>{publishedCount}</strong>
              <span>Published</span>
            </div>
            <div style={styles.performanceItem}>
              <XCircle size={18} color={colors.red} />
              <strong>{failedCount}</strong>
              <span>Failed</span>
            </div>
            <div style={styles.performanceItem}>
              <Clock size={18} color={colors.purple} />
              <strong>{publishingCount}</strong>
              <span>In progress</span>
            </div>
          </div>

          <p style={styles.note}>
            This rate is calculated from published and failed records only.
            Drafts and scheduled posts are excluded.
          </p>
        </article>

        <article style={styles.panel}>
          <h3 style={styles.panelTitle}>Campaign Overview</h3>
          <p style={styles.panelSubtitle}>
            Current campaign status distribution
          </p>

          {[
            { label: "Active Campaigns", value: activeCampaigns, color: colors.green },
            { label: "Completed Campaigns", value: completedCampaigns, color: colors.blue },
            { label: "Other Campaigns", value: otherCampaigns, color: colors.purple },
          ].map((item) => (
            <div key={item.label} style={styles.campaignRow}>
              <div style={styles.statusLabel}>
                <span
                  style={{
                    ...styles.dot,
                    background: item.color,
                  }}
                />
                {item.label}
              </div>
              <strong>{item.value}</strong>
            </div>
          ))}

          <div style={styles.totalLine}>
            Total campaigns: <strong>{campaigns.length}</strong>
          </div>
        </article>
      </section>

      <section style={styles.twoColumn}>
        <article style={styles.panel}>
          <h3 style={styles.panelTitle}>Content Status</h3>
          <p style={styles.panelSubtitle}>
            Your saved social media content
          </p>

          {contentStatuses.map((item) => (
            <div key={item.label} style={styles.contentStatusRow}>
              <div style={styles.contentStatusTop}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
              <div style={styles.progressTrack}>
                <div
                  style={{
                    ...styles.progressBar,
                    width: `${
                      contents.length
                        ? (item.value / contents.length) * 100
                        : 0
                    }%`,
                    background: item.color,
                  }}
                />
              </div>
            </div>
          ))}

          <div style={styles.totalLine}>
            Total content: <strong>{contents.length}</strong>
          </div>
        </article>

        <article style={styles.panel}>
          <h3 style={styles.panelTitle}>Platform Distribution</h3>
          <p style={styles.panelSubtitle}>
            Content created for each social platform
          </p>

          {platformCounts.map((platform) => (
            <div key={platform.name} style={styles.platformRow}>
              <div style={styles.platformName}>
                <Globe size={18} color={platform.color} />
                <span>{platform.name}</span>
              </div>

              <div style={styles.platformBarArea}>
                <div style={styles.platformTrack}>
                  <div
                    style={{
                      ...styles.platformBar,
                      width: `${
                        (platform.count / maxPlatformCount) * 100
                      }%`,
                      background: platform.color,
                    }}
                  />
                </div>
                <strong>{platform.count}</strong>
              </div>
            </div>
          ))}
        </article>
      </section>

      <section style={styles.panel}>
        <h3 style={styles.panelTitle}>Agency Activity</h3>
        <p style={styles.panelSubtitle}>
          Summary of your workspace records
        </p>

        <div style={styles.activityGrid}>
          <div style={styles.activityItem}>
            <Users size={19} color={colors.purple} />
            <div>
              <strong>{clients.length} clients</strong>
              <p>Businesses registered in your workspace</p>
            </div>
          </div>

          <div style={styles.activityItem}>
            <Megaphone size={19} color={colors.blue} />
            <div>
              <strong>{campaigns.length} campaigns</strong>
              <p>Campaigns stored in your database</p>
            </div>
          </div>

          <div style={styles.activityItem}>
            <FileText size={19} color={colors.yellow} />
            <div>
              <strong>{contents.length} content posts</strong>
              <p>Social media posts saved in your library</p>
            </div>
          </div>

          <div style={styles.activityItem}>
            <Send size={19} color={colors.green} />
            <div>
              <strong>{publishedCount} successful publications</strong>
              <p>Posts marked as published in your database</p>
            </div>
          </div>
        </div>
      </section>

      <section style={styles.panel}>
        <div style={styles.tableHeader}>
          <div>
            <h3 style={styles.panelTitle}>Recent Content</h3>
            <p style={styles.panelSubtitle}>
              Latest saved posts from your Content Library
            </p>
          </div>
          <span style={styles.recordCount}>
            {contents.length} records
          </span>
        </div>

        {recentContents.length === 0 ? (
          <div style={styles.empty}>
            No content records yet. Generate and save a post in Content Studio.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th>POST TITLE</th>
                  <th>PLATFORM</th>
                  <th>TYPE</th>
                  <th>STATUS</th>
                  <th>PUBLISHED AT</th>
                </tr>
              </thead>
              <tbody>
                {recentContents.map((post) => (
                  <tr key={post.id}>
                    <td style={styles.postTitle}>{post.title}</td>
                    <td>{post.platform}</td>
                    <td>{post.content_type}</td>
                    <td>
                      <span
                        style={{
                          ...styles.statusBadge,
                          color: statusColor(post.status),
                        }}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td>{formatDate(post.published_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {failedCount > 0 && (
        <section style={styles.failedPanel}>
          <div style={styles.failedHeading}>
            <AlertCircle size={19} color={colors.red} />
            <strong>Publishing errors need attention</strong>
          </div>
          {contents
            .filter((post) => post.status?.toLowerCase() === "failed")
            .slice(0, 5)
            .map((post) => (
              <div key={post.id} style={styles.failedItem}>
                <strong>Post #{post.id}</strong>
                <p>{post.publish_error || "No error details were saved."}</p>
              </div>
            ))}
        </section>
      )}

      <p style={styles.note}>
        Note: Reach, impressions, engagement and conversion figures require
        connected social media account insights. This dashboard reports
        actual records stored in your AgencyOS database, not estimated metrics.
      </p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    color: "#F8FAFC",
    display: "grid",
    gap: 19,
  },
  heading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 15,
    flexWrap: "wrap",
  },
  eyebrow: {
    display: "flex",
    alignItems: "center",
    gap: 7,
    color: colors.purple,
    fontSize: 10,
    fontWeight: 800,
    letterSpacing: 1,
  },
  title: {
    fontSize: 23,
    margin: "8px 0 5px",
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    margin: 0,
  },
  refreshButton: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    background: "#30204F",
    border: "1px solid #6D4AB4",
    borderRadius: 8,
    color: "#DDD6FE",
    padding: "10px 13px",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 11,
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
    gap: 14,
  },
  statCard: {
    background: colors.panel,
    border: `1px solid ${colors.border}`,
    borderRadius: 12,
    padding: 17,
  },
  statTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statLabel: {
    color: "#A7B3C5",
    fontSize: 11,
    fontWeight: 600,
  },
  statIcon: {
    width: 37,
    height: 37,
    borderRadius: 10,
    display: "grid",
    placeItems: "center",
  },
  statValue: {
    fontSize: 29,
    fontWeight: 800,
    marginTop: 13,
  },
  statNote: {
    fontSize: 10,
    color: colors.muted,
    marginTop: 5,
  },
  twoColumn: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))",
    gap: 17,
  },
  panel: {
    background: colors.panel,
    border: `1px solid ${colors.border}`,
    borderRadius: 12,
    padding: 19,
    minWidth: 0,
  },
  panelTitle: {
    fontSize: 14,
    fontWeight: 750,
    margin: 0,
  },
  panelSubtitle: {
    color: colors.muted,
    fontSize: 10,
    margin: "5px 0 17px",
  },
  successRate: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 0 18px",
  },
  successValue: {
    fontSize: 37,
    fontWeight: 800,
    color: colors.green,
  },
  successIcon: {
    width: 52,
    height: 52,
    borderRadius: 13,
    display: "grid",
    placeItems: "center",
    background: `${colors.green}18`,
  },
  performanceGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3,minmax(0,1fr))",
    gap: 10,
  },
  performanceItem: {
    display: "grid",
    justifyItems: "center",
    gap: 7,
    background: "#111C2E",
    padding: 12,
    borderRadius: 9,
    fontSize: 11,
  },
  campaignRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: 12,
    margin: "20px 0",
  },
  statusLabel: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    color: "#CBD5E1",
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: "50%",
  },
  totalLine: {
    borderTop: `1px solid ${colors.border}`,
    paddingTop: 13,
    marginTop: 20,
    color: colors.muted,
    fontSize: 11,
    display: "flex",
    justifyContent: "space-between",
  },
  contentStatusRow: {
    marginBottom: 17,
  },
  contentStatusTop: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 11,
    marginBottom: 8,
  },
  progressTrack: {
    height: 7,
    background: colors.border,
    borderRadius: 20,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 20,
    transition: "width 0.3s ease",
  },
  platformRow: {
    display: "grid",
    gap: 8,
    marginBottom: 17,
  },
  platformName: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    fontSize: 11,
    color: "#CBD5E1",
  },
  platformBarArea: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  platformTrack: {
    flex: 1,
    height: 7,
    background: colors.border,
    borderRadius: 20,
    overflow: "hidden",
  },
  platformBar: {
    height: "100%",
    borderRadius: 20,
  },
  activityGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))",
    gap: 10,
  },
  activityItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: 12,
    padding: "13px 0",
    borderBottom: `1px solid ${colors.border}`,
  },
  tableHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 14,
  },
  recordCount: {
    color: colors.purple,
    fontSize: 10,
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
    fontSize: 11,
  },
  postTitle: {
    minWidth: 180,
    maxWidth: 300,
    overflowWrap: "anywhere",
  },
  statusBadge: {
    display: "inline-block",
    background: "#202C40",
    padding: "5px 9px",
    borderRadius: 20,
    fontWeight: 700,
    textTransform: "capitalize",
  },
  failedPanel: {
    background: "#321D2A",
    border: "1px solid #7F1D3D",
    borderRadius: 12,
    padding: 18,
  },
  failedHeading: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    marginBottom: 12,
  },
  failedItem: {
    borderTop: "1px solid #603044",
    padding: "10px 0",
    fontSize: 11,
  },
  empty: {
    background: "#111827",
    borderRadius: 9,
    padding: 20,
    color: colors.muted,
    textAlign: "center",
    fontSize: 11,
  },
  note: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 1.6,
    margin: 0,
  },
  loading: {
    display: "grid",
    placeItems: "center",
    minHeight: 180,
    color: colors.purple,
    fontSize: 12,
  },
  error: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
    background: "#3B1D2A",
    border: "1px solid #7F1D1D",
    borderRadius: 9,
    padding: 13,
    color: "#FCA5A5",
    fontSize: 12,
  },
  retryButton: {
    marginLeft: "auto",
    border: "none",
    background: "transparent",
    color: "#FFFFFF",
    textDecoration: "underline",
    cursor: "pointer",
  },
};
