import { useState } from "react";
import AuthPage from "./AuthPage";
import Dashboard from "./Dashboard";
import type { User } from "./services/auth";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [activePage, setActivePage] = useState("Dashboard");

  function handleAuthenticated(
    authenticatedUser: User,
    accessToken: string
  ) {
    setUser(authenticatedUser);
    setToken(accessToken);
    setActivePage("Dashboard");
  }

  function handleLogout() {
    setUser(null);
    setToken(null);
    setActivePage("Dashboard");
  }

  if (!user || !token) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <Dashboard
      token={token}
      userName={user.full_name}
      activePage={activePage}
      onNavigate={setActivePage}
      onLogout={handleLogout}
    />
  );
}
