import { useLocation, useNavigate } from "react-router-dom";

const LINKS = [
  { path: "/",                label: "Home" },
  { path: "/recommendations", label: "Discover" },
  { path: "/log",             label: "Log meal" },
  { path: "/graph",           label: "Food graph" },
];

export default function TopNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const token    = localStorage.getItem("nara_token");
  const email    = localStorage.getItem("nara_email") || "";

  const hideOn = ["/login", "/register", "/onboarding"];
  if (hideOn.some((p) => location.pathname.startsWith(p))) return null;

  return (
    <header className="top-nav">
      <div className="top-nav-inner">
        <button
          onClick={() => navigate("/")}
          className="font-serif"
          style={{
            fontSize:      "24px",
            fontWeight:    600,
            fontStyle:     "italic",
            letterSpacing: "-0.03em",
            color:         "var(--ink)",
            lineHeight:    1,
          }}
        >
          nara<span style={{ color: "var(--saffron)" }}>.</span>
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          <nav className="top-nav-links">
            {LINKS.map((link) => {
              const active = location.pathname === link.path;
              return (
                <button
                  key={link.path}
                  onClick={() => navigate(link.path)}
                  style={{
                    fontSize:     "13px",
                    fontWeight:   active ? 600 : 400,
                    color:        active ? "var(--ink)" : "var(--text-secondary)",
                    borderBottom: active ? "1.5px solid var(--ink)" : "1.5px solid transparent",
                    paddingBottom:"2px",
                    transition:   "color 0.15s",
                  }}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {token ? (
            <button
              onClick={() => navigate("/profile")}
              style={{
                padding:      "7px 14px",
                border:       "1px solid var(--ink)",
                background:   "var(--surface)",
                fontSize:     "12px",
                fontWeight:   600,
                color:        "var(--ink)",
                boxShadow:    "var(--shadow-hard-sm)",
              }}
            >
              {email ? email.split("@")[0] : "Profile"}
            </button>
          ) : (
            <button
              onClick={() => navigate("/login")}
              style={{
                padding:    "8px 18px",
                background: "var(--ink)",
                color:      "var(--surface)",
                fontSize:   "12px",
                fontWeight: 600,
                border:     "1px solid var(--ink)",
              }}
            >
              Log in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
