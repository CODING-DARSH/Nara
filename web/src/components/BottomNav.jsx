// NARA — Bottom Navigation
import { useLocation, useNavigate } from "react-router-dom";

const TABS = [
  {
    path: "/",
    label: "Home",
    icon: (active) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M3 9.5L12 3L21 9.5V20C21 20.55 20.55 21 20 21H15V15H9V21H4C3.45 21 3 20.55 3 20V9.5Z"
          fill={active ? "#0f766e" : "none"}
          stroke={active ? "#0f766e" : "#71717a"}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    path: "/recommendations",
    label: "Discover",
    icon: (active) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle
          cx="12" cy="12" r="9"
          stroke={active ? "#0f766e" : "#71717a"}
          strokeWidth="1.8"
        />
        <path
          d="M14.5 9.5L10 10L9.5 14.5L14 14L14.5 9.5Z"
          fill={active ? "#0f766e" : "none"}
          stroke={active ? "#0f766e" : "#71717a"}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    path: "/log",
    label: "Log",
    icon: (active) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle
          cx="12" cy="12" r="9"
          fill={active ? "#0f766e" : "none"}
          stroke={active ? "#0f766e" : "#71717a"}
          strokeWidth="1.8"
        />
        <path
          d="M12 8V16M8 12H16"
          stroke={active ? "#ffffff" : "#71717a"}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    path: "/graph",
    label: "Graph",
    icon: (active) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M3 17L8 12L12 15L17 9L21 12"
          stroke={active ? "#0f766e" : "#71717a"}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M3 21H21"
          stroke={active ? "#0f766e" : "#71717a"}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    path: "/profile",
    label: "Profile",
    icon: (active) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle
          cx="12" cy="8" r="4"
          fill={active ? "#0f766e" : "none"}
          stroke={active ? "#0f766e" : "#71717a"}
          strokeWidth="1.8"
        />
        <path
          d="M4 20C4 16.686 7.582 14 12 14C16.418 14 20 16.686 20 20"
          stroke={active ? "#0f766e" : "#71717a"}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  const noNav = ["/login", "/register", "/onboarding"];
  if (noNav.some((p) => location.pathname.startsWith(p))) return null;

  return (
    <nav
      className="mobile-nav"
      style={{
        position:       "fixed",
        bottom:         0,
        left:           0,
        right:          0,
        height:         "var(--nav-height)",
        background:     "rgba(252,250,245,0.96)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderTop:      "1px solid var(--ink)",
        display:        "flex",
        alignItems:     "center",
        justifyContent: "center",
        paddingBottom:  "env(safe-area-inset-bottom, 0px)",
        zIndex:         100,
      }}
    >
      <div
        style={{
          width:          "100%",
          maxWidth:       "600px",
          display:        "flex",
          alignItems:     "center",
          justifyContent: "space-around",
        }}
      >
        {TABS.map((tab) => {
          const active = location.pathname === tab.path;
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              style={{
                display:        "flex",
                flexDirection:  "column",
                alignItems:     "center",
                gap:            "4px",
                padding:        "8px 16px",
                background:     "none",
                border:         "none",
                cursor:         "pointer",
                transition:     "opacity 0.2s",
                opacity:        active ? 1 : 0.6,
              }}
            >
              {tab.icon(active)}
              <span
                style={{
                  fontSize:   "10px",
                  fontWeight: active ? 600 : 400,
                  color:      active ? "var(--botanical)" : "var(--text-secondary)",
                  letterSpacing: "0.02em",
                }}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}