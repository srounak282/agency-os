
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Zap } from "lucide-react";
import {
  loginUser,
  registerUser,
  getCurrentUser,
  type User,
} from "./services/auth";

interface AuthPageProps {
  onAuthenticated: (user: User, token: string) => void;
}

export default function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        const result = await loginUser({ email, password });
        const user = await getCurrentUser(result.access_token);
        onAuthenticated(user, result.access_token);
      } else {
        await registerUser({
          full_name: fullName,
          email,
          password,
        });

        setIsLogin(true);
        setPassword("");
        setError("Account created successfully. Please log in.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  const colors = {
    background: "#0B1020",
    panel: "#111A2E",
    accent: "#8B7CFF",
    text: "#F4F5FA",
    muted: "#929CB2",
    border: "#26324A",
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px 14px",
    borderRadius: "9px",
    border: `1px solid ${colors.border}`,
    background: "#0B1427",
    color: colors.text,
    fontSize: "14px",
    outline: "none",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: colors.background,
        color: colors.text,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "30px 18px",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "1040px",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          background: colors.panel,
          border: `1px solid ${colors.border}`,
          borderRadius: "20px",
          overflow: "hidden",
          boxShadow: "0 25px 80px rgba(0,0,0,0.3)",
        }}
      >
        <div
          style={{
            padding: "55px 42px",
            background:
              "radial-gradient(circle at 20% 20%, #342A70, transparent 48%), linear-gradient(145deg, #171D3C, #10172B)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            minHeight: "510px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  background: colors.accent,
                  borderRadius: 12,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Zap size={23} color="white" fill="white" />
              </div>
              <span style={{ fontSize: 21, fontWeight: 750 }}>
                AgencyOS <span style={{ color: colors.accent }}>AI</span>
              </span>
            </div>

            <div style={{ marginTop: 85 }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  padding: "7px 11px",
                  border: "1px solid #514A86",
                  borderRadius: 30,
                  color: "#C5BCFF",
                  fontSize: 12,
                }}
              >
                <ShieldCheck size={14} />
                Intelligent Agency Management
              </div>

              <h1
                style={{
                  fontSize: 39,
                  lineHeight: 1.2,
                  letterSpacing: "-1.5px",
                  marginTop: 24,
                  marginBottom: 16,
                }}
              >
                Run your agency.
                <br />
                <span style={{ color: "#A99CFF" }}>Smarter with AI.</span>
              </h1>

              <p
                style={{
                  color: "#AAB2C7",
                  fontSize: 15,
                  lineHeight: 1.8,
                  maxWidth: 360,
                }}
              >
                Manage clients, campaigns and marketing workflows from one
                intelligent workspace.
              </p>
            </div>
          </div>

          <p style={{ color: "#8993AA", fontSize: 12 }}>
            © 2026 AgencyOS AI. All rights reserved.
          </p>
        </div>

        <div
          style={{
            padding: "55px 42px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div style={{ maxWidth: 370, width: "100%", margin: "0 auto" }}>
            <p
              style={{
                color: colors.accent,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: 1.5,
                textTransform: "uppercase",
              }}
            >
              {isLogin ? "Welcome back" : "Get started"}
            </p>

            <h2 style={{ fontSize: 29, margin: "10px 0" }}>
              {isLogin ? "Sign in to your account" : "Create your account"}
            </h2>

            <p style={{ color: colors.muted, fontSize: 14, marginBottom: 30 }}>
              {isLogin
                ? "Enter your details to access your workspace."
                : "Create an account to start managing your agency."}
            </p>

            <form onSubmit={handleSubmit}>
              {!isLogin && (
                <div style={{ marginBottom: 18 }}>
                  <label style={labelStyle}>Full name</label>
                  <input
                    style={inputStyle}
                    type="text"
                    placeholder="Your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    minLength={2}
                    maxLength={150}
                    required
                  />
                </div>
              )}

              <div style={{ marginBottom: 18 }}>
                <label style={labelStyle}>Email address</label>
                <input
                  style={inputStyle}
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={labelStyle}>Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    style={{ ...inputStyle, paddingRight: 45 }}
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={isLogin ? undefined : 8}
                    maxLength={128}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    style={{
                      position: "absolute",
                      right: 12,
                      top: 12,
                      background: "transparent",
                      border: "none",
                      color: colors.muted,
                      cursor: "pointer",
                    }}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
                {!isLogin && (
                  <p style={{ color: colors.muted, fontSize: 11, marginTop: 7 }}>
                    Use at least 8 characters.
                  </p>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  style={{
                    background: "#39202B",
                    border: "1px solid #794052",
                    color: "#FFB8C6",
                    borderRadius: 8,
                    padding: 12,
                    fontSize: 13,
                    marginBottom: 18,
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  padding: 14,
                  border: "none",
                  borderRadius: 9,
                  background: colors.accent,
                  color: "white",
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: loading ? "wait" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 9,
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading
                  ? "Please wait..."
                  : isLogin
                    ? "Sign in"
                    : "Create account"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>

            <div
              style={{
                marginTop: 25,
                textAlign: "center",
                color: colors.muted,
                fontSize: 13,
              }}
            >
              {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError("");
                  setPassword("");
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#A99CFF",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                {isLogin ? "Create account" : "Sign in"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 700px) {
          .auth-unused { display: none; }
        }
      `}</style>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 13,
  fontWeight: 600,
  marginBottom: 8,
  color: "#DCE1EF",
};
