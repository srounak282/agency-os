
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Calendar, Sparkles, FileText, Megaphone,
  BarChart3, Users, Settings, Search, Bell, Plus, 
  CheckCircle2, Activity, Zap, Camera, Globe, MoreHorizontal,
  RefreshCw,
} from "lucide-react";

import { checkBackendHealth } from "./services/api";
import { getClients, type Client } from "./services/clients";
import { getCampaigns, type Campaign } from "./services/campaigns";
import { getContents, type ContentPost } from "./services/content";

import ClientsPage from "./ClientsPage";
import CampaignsPage from "./CampaignsPage";
import ContentStudioPage from "./ContentStudioPage";
import ContentLibraryPage from "./ContentLibraryPage";
import AnalyticsPage from "./AnalyticsPage";
import CalendarPage from "./CalendarPage";

interface DashboardProps {
  token: string;
  userName: string;
  activePage: string;
  onNavigate: (page: string) => void;
  onLogout: () => void;
}

type RangeOption = "Last 12 months" | "Last 30 days" | "Last 7 days";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Campaigns", icon: Megaphone },
  { label: "Content Studio", icon: Sparkles },
  { label: "Content Library", icon: FileText },
  { label: "Calendar", icon: Calendar },
  { label: "Analytics", icon: BarChart3 },
  { label: "Clients", icon: Users },
];

function getPostDate(post: ContentPost): Date | null {
  const value = (post as ContentPost & { created_at?: string | null }).created_at;
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildActivity(
  posts: ContentPost[],
  range: RangeOption
): { label: string; count: number }[] {
  const now = new Date();

  if (range === "Last 12 months") {
    const buckets = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
      return {
        label: date.toLocaleDateString("en", { month: "short" }),
        year: date.getFullYear(),
        month: date.getMonth(),
        count: 0,
      };
    });

    posts.forEach((post) => {
      const date = getPostDate(post);
      if (!date) return;
      const bucket = buckets.find(
        (item) =>
          item.year === date.getFullYear() &&
          item.month === date.getMonth()
      );
      if (bucket) bucket.count += 1;
    });

    return buckets;
  }

  const days = range === "Last 7 days" ? 7 : 30;
  const buckets = Array.from({ length: days }, (_, index) => {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (days - 1 - index));

    return {
      label:
        days === 7
          ? date.toLocaleDateString("en", { weekday: "short" })
          : date.toLocaleDateString("en", {
              day: "numeric",
              month: "short",
            }),
      dateKey: date.toDateString(),
      count: 0,
    };
  });

  posts.forEach((post) => {
    const date = getPostDate(post);
    if (!date) return;
    const bucket = buckets.find(
      (item) => item.dateKey === new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
      ).toDateString()
    );
    if (bucket) bucket.count += 1;
  });

  return buckets;
}

function Dashboard({
  token,
  userName,
  activePage,
  onNavigate,
  onLogout,
}: DashboardProps) {
  const [backendStatus, setBackendStatus] = useState("Checking...");
  const [backendConnected, setBackendConnected] = useState(false);

  const [clients, setClients] = useState<Client[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [contents, setContents] = useState<ContentPost[]>([]);

  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [range, setRange] = useState<RangeOption>("Last 12 months");

  async function loadDashboardData() {
    setDataLoading(true);
    setDataError("");

    try {
      const [clientData, campaignData, contentData] = await Promise.all([
        getClients(token),
        getCampaigns(token),
        getContents(token),
      ]);

      setClients(clientData);
      setCampaigns(campaignData);
      setContents(contentData);
    } catch (error) {
      setDataError(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard data."
      );
    } finally {
      setDataLoading(false);
    }
  }

  useEffect(() => {
    let mounted = true;

    checkBackendHealth()
      .then((data) => {
        if (mounted) {
          setBackendStatus(data.status);
          setBackendConnected(true);
        }
      })
      .catch(() => {
        if (mounted) {
          setBackendStatus("Disconnected");
          setBackendConnected(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function load() {
      setDataLoading(true);
      setDataError("");

      try {
        const [clientData, campaignData, contentData] = await Promise.all([
          getClients(token),
          getCampaigns(token),
          getContents(token),
        ]);

        if (mounted) {
          setClients(clientData);
          setCampaigns(campaignData);
          setContents(contentData);
        }
      } catch (error) {
        if (mounted) {
          setDataError(
            error instanceof Error
              ? error.message
              : "Unable to load dashboard data."
          );
        }
      } finally {
        if (mounted) setDataLoading(false);
      }
    }

    load();

    return () => {
      mounted = false;
    };
  }, [token]);

  const activeCampaigns = campaigns.filter(
    (item) => item.status.toLowerCase() === "active"
  ).length;

  const publishedPosts = contents.filter(
    (item) => item.status.toLowerCase() === "published"
  ).length;

  const scheduledPosts = contents.filter(
    (item) => item.status.toLowerCase() === "scheduled"
  ).length;

  const failedPosts = contents.filter(
    (item) => item.status.toLowerCase() === "failed"
  ).length;

  const draftPosts = contents.filter(
    (item) => item.status.toLowerCase() === "draft"
  ).length;

  const activity = useMemo(
    () => buildActivity(contents, range),
    [contents, range]
  );

  const maxActivity = Math.max(1, ...activity.map((item) => item.count));
  const activityTotal = activity.reduce((sum, item) => sum + item.count, 0);

  const metrics = [
    {
      title: "Total Clients",
      value: clients.length,
      description: "Saved client records",
      icon: Users,
      color: "#A78BFA",
    },
    {
      title: "Active Campaigns",
      value: activeCampaigns,
      description: `${campaigns.length} total campaigns`,
      icon: Megaphone,
      color: "#34D399",
    },
    {
      title: "Total Content",
      value: contents.length,
      description: "Saved content records",
      icon: FileText,
      color: "#FBBF24",
    },
    {
      title: "Published Posts",
      value: publishedPosts,
      description: `${scheduledPosts} scheduled posts`,
      icon: CheckCircle2,
      color: "#38BDF8",
    },
  ];

  const handleNavigation = (page: string) => onNavigate(page);

  return (
    <div style={styles.app}>
      <aside style={styles.sidebar}>
        <div style={styles.brand}>
          <div style={styles.brandIcon}>
            <Sparkles size={23} color="#FFFFFF" />
          </div>
          <div>
            <div style={styles.brandName}>AgencyOS</div>
            <div style={styles.brandSubtitle}>AI MARKETING PLATFORM</div>
          </div>
        </div>

        <div style={styles.workspace}>
          <div style={styles.workspaceAvatar}>A</div>
          <div style={{ flex: 1 }}>
            <div style={styles.workspaceName}>My Agency</div>
            <div style={styles.workspaceType}>Professional Workspace</div>
          </div>
        </div>

        <div style={styles.navHeading}>WORKSPACE</div>

        <nav style={styles.nav}>
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.label;

            return (
              <button
                key={item.label}
                onClick={() => handleNavigation(item.label)}
                style={{
                  ...styles.navItem,
                  ...(active ? styles.navActive : {}),
                }}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div style={styles.navHeading}>PREFERENCES</div>

        <button
          onClick={() => handleNavigation("Settings")}
          style={{
            ...styles.navItem,
            ...(activePage === "Settings" ? styles.navActive : {}),
          }}
        >
          <Settings size={19} />
          <span>Settings</span>
        </button>

        <div style={styles.sidebarBottom}>
          <div style={styles.upgradeCard}>
            <div style={styles.upgradeIcon}>
              <Zap size={18} />
            </div>
            <strong>Unlock more with AI</strong>
            <p>Explore intelligent automation for your agency.</p>
            <button
              style={styles.upgradeButton}
              onClick={() => handleNavigation("Content Studio")}
            >
              Explore features
            </button>
          </div>

          <div style={styles.profile}>
            <div style={styles.profileAvatar}>
              {userName.charAt(0).toUpperCase()}
            </div>
            <div style={{ flex: 1 }}>
              <strong style={styles.profileName}>{userName}</strong>
              <div style={styles.profileEmail}>Signed in</div>
            </div>
            <button
              onClick={onLogout}
              title="Logout"
              style={styles.logoutButton}
            >
              <MoreHorizontal size={19} />
            </button>
          </div>
        </div>
      </aside>

      <main style={styles.main}>
        <header style={styles.header}>
          <div>
            <div style={styles.breadcrumb}>Workspace / {activePage}</div>
            <h1 style={styles.pageTitle}>{activePage}</h1>
          </div>

          <div style={styles.headerActions}>
            <div style={styles.searchBox}>
              <Search size={17} color="#94A3B8" />
              <span>Search anything...</span>
              <kbd style={styles.kbd}>⌘ K</kbd>
            </div>

            <button style={styles.iconButton} title="Notifications">
              <Bell size={19} />
            </button>

            <div style={styles.headerAvatar}>
              {userName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div style={styles.content}>
          {activePage === "Clients" ? (
            <ClientsPage token={token} />
          ) : activePage === "Campaigns" ? (
            <CampaignsPage token={token} />
          ) : activePage === "Content Studio" ? (
            <ContentStudioPage token={token} />
          ) : activePage === "Content Library" ? (
            <ContentLibraryPage token={token} />
          ) : activePage === "Analytics" ? (
            <AnalyticsPage token={token} />
          ) : activePage === "Calendar" ? (
            <CalendarPage token={token} />
          ) : activePage === "Dashboard" ? (
            <>
              <section style={styles.welcomeRow}>
                <div>
                  <h2 style={styles.welcomeTitle}>
                    Welcome back, {userName} 👋
                  </h2>
                  <p style={styles.welcomeText}>
                    Here's what's happening with your agency today.
                  </p>
                </div>

                <button
                  style={styles.primaryButton}
                  onClick={() => handleNavigation("Campaigns")}
                >
                  <Plus size={17} /> Create Campaign
                </button>
              </section>

              <section style={styles.connectionCard}>
                <div style={styles.connectionLeft}>
                  <div
                    style={{
                      ...styles.connectionIcon,
                      background: backendConnected ? "#123524" : "#3A2B16",
                    }}
                  >
                    <Activity
                      size={19}
                      color={backendConnected ? "#16A34A" : "#D97706"}
                    />
                  </div>
                  <div>
                    <strong style={styles.connectionTitle}>
                      Backend Connection
                    </strong>
                    <div style={styles.connectionDescription}>
                      {backendConnected
                        ? "Your dashboard is communicating with the API."
                        : "Waiting for the backend connection."}
                    </div>
                  </div>
                </div>

                <div style={styles.connectionRight}>
                  <span
                    style={{
                      ...styles.statusDot,
                      background: backendConnected ? "#16A34A" : "#D97706",
                    }}
                  />
                  <strong
                    style={{
                      color: backendConnected ? "#86EFAC" : "#FCD34D",
                      fontSize: 13,
                    }}
                  >
                    {backendStatus}
                  </strong>
                </div>
              </section>

              {dataError && (
                <section style={styles.errorCard}>
                  <strong>Unable to load dashboard data</strong>
                  <p>{dataError}</p>
                  <button
                    style={styles.retryButton}
                    onClick={loadDashboardData}
                  >
                    <RefreshCw size={14} /> Try again
                  </button>
                </section>
              )}

              <section style={styles.metricGrid}>
                {metrics.map((metric) => {
                  const Icon = metric.icon;

                  return (
                    <article key={metric.title} style={styles.metricCard}>
                      <div style={styles.metricTop}>
                        <span style={styles.metricTitle}>{metric.title}</span>
                        <div
                          style={{
                            ...styles.metricIcon,
                            background: `${metric.color}18`,
                            color: metric.color,
                          }}
                        >
                          <Icon size={19} />
                        </div>
                      </div>
                      <div style={styles.metricValue}>
                        {dataLoading ? "…" : metric.value}
                      </div>
                      <div style={styles.metricCompared}>
                        {metric.description}
                      </div>
                    </article>
                  );
                })}
              </section>

              <section style={styles.middleGrid}>
                <div style={styles.panel}>
                  <div style={styles.panelHeader}>
                    <div>
                      <h3 style={styles.panelTitle}>
                        Content Creation Activity
                      </h3>
                      <p style={styles.panelDescription}>
                        Actual saved posts created during the selected period
                      </p>
                    </div>

                    <select
                      style={styles.select}
                      value={range}
                      onChange={(event) =>
                        setRange(event.target.value as RangeOption)
                      }
                    >
                      <option>Last 12 months</option>
                      <option>Last 30 days</option>
                      <option>Last 7 days</option>
                    </select>
                  </div>

                  <div style={styles.chartSummary}>
                    <strong>{dataLoading ? "…" : activityTotal}</strong>
                    <span> posts created in this period</span>
                  </div>

                  <div style={styles.chart}>
                    {activity.map((item, index) => (
                      <div
                        key={`${item.label}-${index}`}
                        style={styles.chartColumn}
                        title={`${item.label}: ${item.count} posts`}
                      >
                        <div
                          style={{
                            ...styles.chartBar,
                            height: `${Math.max(
                              item.count === 0 ? 0 : 6,
                              (item.count / maxActivity) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  <div style={styles.chartLabels}>
                    {activity.map((item, index) => (
                      <span key={`${item.label}-${index}`}>{item.label}</span>
                    ))}
                  </div>
                  {activityTotal === 0 && !dataLoading && (
                    <p style={styles.emptyChart}>
                      No content creation records found for this period.
                    </p>
                  )}
                </div>

                <div style={styles.panel}>
                  <div style={styles.panelHeader}>
                    <div>
                      <h3 style={styles.panelTitle}>Content Overview</h3>
                      <p style={styles.panelDescription}>
                        Current status of your saved content
                      </p>
                    </div>
                    <FileText size={21} color="#A78BFA" />
                  </div>

                  {[
                    { label: "Draft", value: draftPosts, color: "#FBBF24" },
                    { label: "Scheduled", value: scheduledPosts, color: "#38BDF8" },
                    { label: "Published", value: publishedPosts, color: "#34D399" },
                    { label: "Failed", value: failedPosts, color: "#F87171" },
                  ].map((item) => (
                    <div key={item.label} style={styles.statusRow}>
                      <div style={styles.statusLabel}>
                        <span
                          style={{
                            ...styles.statusDot,
                            background: item.color,
                          }}
                        />
                        {item.label}
                      </div>
                      <strong>{dataLoading ? "…" : item.value}</strong>
                    </div>
                  ))}

                  <button
                    style={styles.aiButton}
                    onClick={() => handleNavigation("Content Library")}
                  >
                    <FileText size={15} /> Open Content Library
                  </button>
                </div>
              </section>

              <section style={styles.insightsGrid}>
                <article style={styles.insightCard}>
                  <Globe size={20} color="#A78BFA" />
                  <div>
                    <strong>Reach and impressions</strong>
                    <p>Not connected. Connect social media insights to report real reach.</p>
                  </div>
                </article>
                <article style={styles.insightCard}>
                  <Activity size={20} color="#38BDF8" />
                  <div>
                    <strong>Engagement rate</strong>
                    <p>Not connected. No engagement percentage is estimated.</p>
                  </div>
                </article>
                <article style={styles.insightCard}>
                  <Zap size={20} color="#FBBF24" />
                  <div>
                    <strong>Conversions</strong>
                    <p>Not connected. Conversion tracking is not yet integrated.</p>
                  </div>
                </article>
              </section>

              <section style={styles.panel}>
                <div style={styles.panelHeader}>
                  <div>
                    <h3 style={styles.panelTitle}>Recent Campaigns</h3>
                    <p style={styles.panelDescription}>
                      Campaign records retrieved from your database
                    </p>
                  </div>
                  <span style={styles.panelDescription}>
                    {dataLoading ? "Loading..." : `${campaigns.length} campaigns`}
                  </span>
                </div>

                <div style={{ overflowX: "auto" }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>CAMPAIGN</th>
                        <th style={styles.th}>PLATFORM</th>
                        <th style={styles.th}>STATUS</th>
                        <th style={styles.th}>BUDGET</th>
                        <th style={styles.th}>CLIENT ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dataLoading ? (
                        <tr><td style={styles.td} colSpan={5}>Loading campaigns...</td></tr>
                      ) : campaigns.length === 0 ? (
                        <tr><td style={styles.td} colSpan={5}>No campaigns found.</td></tr>
                      ) : campaigns.slice(0, 5).map((campaign) => (
                        <tr key={campaign.id}>
                          <td style={styles.td}>
                            <strong style={styles.campaignName}>
                              {campaign.campaign_name}
                            </strong>
                          </td>
                          <td style={styles.td}>
                            <div style={styles.platform}>
                              {campaign.platform.toLowerCase() === "instagram"
                                ? <Camera size={17} color="#E879F9" />
                                : <Globe size={17} color="#60A5FA" />}
                              {campaign.platform}
                            </div>
                          </td>
                          <td style={styles.td}>
                            <span style={styles.campaignStatus}>
                              {campaign.status}
                            </span>
                          </td>
                          <td style={styles.td}>
                            {Number(campaign.budget).toLocaleString()}
                          </td>
                          <td style={styles.td}>{campaign.client_id}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section style={styles.panel}>
                <div style={styles.panelHeader}>
                  <div>
                    <h3 style={styles.panelTitle}>Your Clients</h3>
                    <p style={styles.panelDescription}>
                      Client records retrieved from your database
                    </p>
                  </div>
                  <span style={styles.panelDescription}>
                    {dataLoading ? "Loading..." : `${clients.length} clients`}
                  </span>
                </div>

                <div style={{ overflowX: "auto" }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>BUSINESS NAME</th>
                        <th style={styles.th}>INDUSTRY</th>
                        <th style={styles.th}>CONTACT EMAIL</th>
                        <th style={styles.th}>WEBSITE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dataLoading ? (
                        <tr><td style={styles.td} colSpan={4}>Loading clients...</td></tr>
                      ) : clients.length === 0 ? (
                        <tr><td style={styles.td} colSpan={4}>No clients found.</td></tr>
                      ) : clients.slice(0, 5).map((client) => (
                        <tr key={client.id}>
                          <td style={styles.td}>
                            <strong style={styles.campaignName}>
                              {client.business_name}
                            </strong>
                          </td>
                          <td style={styles.td}>{client.industry || "—"}</td>
                          <td style={styles.td}>{client.contact_email || "—"}</td>
                          <td style={styles.td}>{client.website || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <footer style={styles.footer}>
                <span>© 2026 AgencyOS AI. All rights reserved.</span>
                <span>Powered by intelligent automation.</span>
              </footer>
            </>
          ) : (
            <section style={styles.panel}>
              <h2 style={styles.panelTitle}>{activePage}</h2>
              <p style={styles.panelDescription}>This module is coming soon.</p>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  app: { display: "flex", minHeight: "100vh", background: "#0B1120", color: "#F8FAFC", fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif" },
  sidebar: { width: 250, minWidth: 250, background: "#111827", borderRight: "1px solid #273449", padding: "25px 17px", display: "flex", flexDirection: "column", minHeight: "100vh", boxSizing: "border-box" },
  brand: { display: "flex", alignItems: "center", gap: 11, marginBottom: 32 },
  brandIcon: { width: 42, height: 42, borderRadius: 13, background: "linear-gradient(135deg,#7C3AED,#4F46E5)", display: "flex", alignItems: "center", justifyContent: "center" },
  brandName: { fontSize: 20, fontWeight: 800, letterSpacing: "-0.7px" },
  brandSubtitle: { fontSize: 9, color: "#94A3B8", letterSpacing: 1.2, marginTop: 3 },
  workspace: { display: "flex", alignItems: "center", gap: 10, padding: 12, border: "1px solid #273449", borderRadius: 12, marginBottom: 30 },
  workspaceAvatar: { width: 34, height: 34, borderRadius: 10, background: "#292044", color: "#C4B5FD", display: "grid", placeItems: "center", fontWeight: 800 },
  workspaceName: { fontSize: 13, fontWeight: 700 },
  workspaceType: { fontSize: 10, color: "#94A3B8", marginTop: 3 },
  navHeading: { fontSize: 10, fontWeight: 700, color: "#94A3B8", letterSpacing: 1, margin: "0 0 12px 10px" },
  nav: { display: "grid", gap: 5, marginBottom: 28 },
  navItem: { display: "flex", alignItems: "center", gap: 12, width: "100%", border: "none", background: "transparent", color: "#A7B3C5", borderRadius: 9, padding: "12px 11px", fontSize: 13, fontWeight: 600, cursor: "pointer", textAlign: "left" },
  navActive: { background: "#30204F", color: "#A78BFA" },
  sidebarBottom: { marginTop: "auto" },
  upgradeCard: { background: "linear-gradient(145deg,#1D1B32,#172033)", padding: 15, borderRadius: 13, marginBottom: 20 },
  upgradeIcon: { color: "#C4B5FD", marginBottom: 10 },
  upgradeButton: { display: "flex", alignItems: "center", gap: 5, background: "transparent", border: "none", color: "#A78BFA", fontWeight: 700, fontSize: 11, padding: 0, cursor: "pointer" },
  profile: { display: "flex", alignItems: "center", gap: 10, borderTop: "1px solid #273449", paddingTop: 17 },
  profileAvatar: { width: 35, height: 35, borderRadius: "50%", background: "#31234D", color: "#DDD6FE", display: "grid", placeItems: "center", fontWeight: 800 },
  profileName: { fontSize: 12 },
  profileEmail: { fontSize: 10, color: "#94A3B8", marginTop: 3 },
  logoutButton: { border: "none", background: "transparent", cursor: "pointer", color: "#94A3B8", padding: 5 },
  main: { flex: 1, minWidth: 0 },
  header: { minHeight: 83, padding: "0 35px", background: "#111827", borderBottom: "1px solid #273449", display: "flex", justifyContent: "space-between", alignItems: "center" },
  breadcrumb: { color: "#94A3B8", fontSize: 11, marginBottom: 5 },
  pageTitle: { fontSize: 21, fontWeight: 750, margin: 0, letterSpacing: "-0.5px" },
  headerActions: { display: "flex", alignItems: "center", gap: 17 },
  searchBox: { display: "flex", alignItems: "center", gap: 9, padding: "10px 12px", border: "1px solid #273449", borderRadius: 9, color: "#94A3B8", fontSize: 11, width: 205 },
  kbd: { marginLeft: "auto", background: "#202C40", padding: "3px 5px", borderRadius: 4 },
  iconButton: { position: "relative", border: "none", background: "transparent", color: "#A7B3C5", cursor: "pointer" },
  headerAvatar: { width: 34, height: 34, display: "grid", placeItems: "center", borderRadius: "50%", background: "#292044", color: "#DDD6FE", fontWeight: 800 },
  content: { padding: "29px 35px", maxWidth: 1600, margin: "0 auto" },
  welcomeRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22, gap: 15 },
  welcomeTitle: { fontSize: 21, margin: "0 0 6px", letterSpacing: "-0.5px" },
  welcomeText: { fontSize: 12, color: "#94A3B8", margin: 0 },
  primaryButton: { display: "flex", alignItems: "center", gap: 8, background: "#7044D8", color: "#FFFFFF", border: "none", padding: "12px 17px", borderRadius: 9, fontSize: 12, fontWeight: 700, cursor: "pointer" },
  connectionCard: { display: "flex", alignItems: "center", justifyContent: "space-between", background: "#111827", border: "1px solid #273449", borderRadius: 12, padding: "13px 17px", marginBottom: 19 },
  connectionLeft: { display: "flex", alignItems: "center", gap: 12 },
  connectionIcon: { width: 38, height: 38, borderRadius: 10, display: "grid", placeItems: "center" },
  connectionTitle: { fontSize: 12 },
  connectionDescription: { fontSize: 10, color: "#94A3B8", marginTop: 4 },
  connectionRight: { display: "flex", alignItems: "center", gap: 7 },
  statusDot: { width: 8, height: 8, borderRadius: "50%" },
  metricGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16, marginBottom: 19 },
  metricCard: { background: "#151F32", border: "1px solid #273449", borderRadius: 12, padding: 18 },
  metricTop: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  metricTitle: { fontSize: 11, color: "#A7B3C5", fontWeight: 600 },
  metricIcon: { width: 36, height: 36, borderRadius: 10, display: "grid", placeItems: "center" },
  metricValue: { fontSize: 27, fontWeight: 800, letterSpacing: "-1px", marginTop: 13 },
  metricCompared: { color: "#94A3B8", marginTop: 8, fontSize: 10 },
  middleGrid: { display: "grid", gridTemplateColumns: "1.55fr 1fr", gap: 17, marginBottom: 19 },
  panel: { background: "#151F32", border: "1px solid #273449", borderRadius: 12, padding: 20, marginBottom: 19, minWidth: 0 },
  panelHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 },
  panelTitle: { fontSize: 14, margin: 0, fontWeight: 750 },
  panelDescription: { fontSize: 10, color: "#94A3B8", margin: "5px 0 0" },
  select: { border: "1px solid #273449", borderRadius: 7, padding: 8, fontSize: 10, color: "#A7B3C5", background: "#111827" },
  chartSummary: { marginTop: 22, fontSize: 11, color: "#94A3B8" },
  chart: { height: 145, display: "flex", alignItems: "end", gap: 8, padding: "15px 4px 0", borderBottom: "1px solid #273449" },
  chartColumn: { flex: 1, height: "100%", display: "flex", alignItems: "end", minWidth: 0 },
  chartBar: { width: "100%", borderRadius: "5px 5px 0 0", background: "linear-gradient(180deg,#9B7AEF,#7044D8)", minHeight: 0 },
  chartLabels: { display: "flex", justifyContent: "space-between", gap: 4, color: "#94A3B8", fontSize: 9, paddingTop: 10 },
  emptyChart: { color: "#94A3B8", fontSize: 11, textAlign: "center", marginTop: 15 },
  statusRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "13px 0", borderBottom: "1px solid #273449", color: "#CBD5E1", fontSize: 12 },
  statusLabel: { display: "flex", alignItems: "center", gap: 9 },
  aiButton: { display: "inline-flex", alignItems: "center", gap: 7, border: "none", background: "#7044D8", color: "#FFFFFF", borderRadius: 8, padding: "10px 13px", fontSize: 10, fontWeight: 700, cursor: "pointer", marginTop: 17 },
  insightsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14, marginBottom: 19 },
  insightCard: { display: "flex", alignItems: "flex-start", gap: 12, background: "#151F32", border: "1px solid #273449", borderRadius: 12, padding: 17, fontSize: 12 },
  errorCard: { background: "#3A1720", border: "1px solid #7F1D1D", borderRadius: 10, padding: 15, color: "#FCA5A5", marginBottom: 18, fontSize: 12 },
  retryButton: { display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 12px", background: "#7044D8", border: 0, borderRadius: 7, color: "white", cursor: "pointer" },
  table: { width: "100%", borderCollapse: "collapse", marginTop: 17, textAlign: "left" },
  th: { color: "#94A3B8", fontSize: 9, letterSpacing: 0.7, padding: "12px 10px", borderBottom: "1px solid #273449" },
  td: { padding: "15px 10px", borderBottom: "1px solid #273449", fontSize: 11, color: "#CBD5E1", whiteSpace: "nowrap" },
  campaignName: { color: "#E2E8F0", fontSize: 11 },
  platform: { display: "flex", alignItems: "center", gap: 7 },
  campaignStatus: { padding: "5px 9px", borderRadius: 20, fontSize: 9, fontWeight: 700, background: "#202C40", color: "#CBD5E1" },
  footer: { display: "flex", justifyContent: "space-between", color: "#94A3B8", fontSize: 10, padding: "5px 0 20px" },
};

export default Dashboard;
