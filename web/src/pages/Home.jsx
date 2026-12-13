// NARA — Editorial Home Page (matches reference design)
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { user, meals, recommendations } from "../services/api";
import { useAppContext, useFoodGraphVersion } from "../context/AppContext";
import { formatDishName, cuisineImage } from "../utils/cuisine";
import { DishPlate, GiMeter, MacroBar, FitSeal } from "../components/EditorialUI";

const CRAVING_STRIP = [
  { id: "biryani",      label: "Biryani" },
  { id: "south_indian", label: "South Indian" },
  { id: "north_indian", label: "North Indian" },
  { id: "street_food",  label: "Street Food" },
  { id: "dessert",      label: "Desserts" },
  { id: "beverage",     label: "Chai & Coffee" },
];

const DEFAULT_LOCATION = { lat: 12.9716, lng: 77.5946 };

export default function Home() {
  const navigate = useNavigate();
  const { notifyMealLogged } = useAppContext();
  const graphVersion = useFoodGraphVersion();
  const isLoggedIn = Boolean(localStorage.getItem("nara_token"));

  const [graph,     setGraph]     = useState(null);
  const [restos,    setRestos]    = useState([]);
  const [sessionId, setSessionId] = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [logInput,  setLogInput]  = useState("");
  const [logging,   setLogging]   = useState(false);
  const [logSuccess, setLogSuccess] = useState(false);
  const [logError,   setLogError]   = useState("");

  const now = new Date();
  const dayName = now.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
  const hour = now.getHours();
  const mealWindow = hour < 11 ? "BREAKFAST" : hour < 16 ? "LUNCH" : hour < 19 ? "SNACK" : "DINNER";

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const tasks = [
          recommendations.getWithRestaurants(DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng, null, 8),
        ];
        if (isLoggedIn) {
          tasks.push(user.getFoodGraph());
        }
        const results = await Promise.allSettled(tasks);
        if (cancelled) return;
        if (results[0].status === "fulfilled") {
          setRestos(results[0].value?.restaurants || []);
          setSessionId(results[0].value?.session_id || null);
        }
        if (isLoggedIn && results[1]?.status === "fulfilled") {
          setGraph(results[1].value);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [graphVersion, isLoggedIn]);

  async function quickLog(text) {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }
    setLogging(true);
    setLogError("");
    try {
      await meals.logText(text);
      setLogSuccess(true);
      setTimeout(() => setLogSuccess(false), 2500);
      await notifyMealLogged();
    } catch (e) {
      setLogError(e.message || "Could not log meal right now");
    } finally {
      setLogging(false);
    }
  }

  async function handleLogSubmit(e) {
    e.preventDefault();
    if (!logInput.trim()) return;
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }
    const text = logInput;
    setLogInput("");
    await quickLog(text);
  }

  const last24 = graph?.last_24h || {};
  const cal    = Math.round(last24.calories_kcal || 0);
  const prot   = Math.round(last24.protein_g || 0);
  const carbs  = Math.round(last24.carbs_g || 0);
  const fat    = Math.round(last24.fat_g || 0);
  const total  = graph?.total_meals_logged || 0;
  const calGoal = 1800;
  const remaining = Math.max(0, calGoal - cal);

  const featuredResto = restos[0] || null;
  const secondaryRestos = restos.slice(1, 5);

  return (
    <div className="page">
      {/* 2-Column Editorial Hero */}
      <section className="grid-hero" style={{ paddingBottom: "32px", borderBottom: "1px solid var(--border)", marginBottom: "28px" }}>
        <div>
          <div className="micro-label" style={{ marginBottom: "14px" }}>
            {dayName} {mealWindow} · BENGALURU
          </div>
          <h1 className="font-serif" style={{ fontSize: "clamp(38px, 5vw, 56px)", fontWeight: 400, lineHeight: 1.05, letterSpacing: "-0.025em", marginBottom: "28px" }}>
            Eat well,<br />
            <em>without</em> the<br />
            arithmetic.
          </h1>

          <div className="micro-label" style={{ marginBottom: "8px" }}>
            LOG A MEAL IN YOUR OWN WORDS
          </div>
          <form onSubmit={handleLogSubmit} style={{ display: "flex", alignItems: "center", gap: "10px", borderBottom: "1.5px solid var(--ink)", paddingBottom: "8px", marginBottom: "14px" }}>
            <input
              style={{ flex: 1, fontSize: "15px" }}
              placeholder={isLoggedIn ? "Had masala dosa and filter coffee..." : "Sign in to log a meal (e.g. Had masala dosa)..."}
              value={logInput}
              onChange={e => setLogInput(e.target.value)}
              disabled={logging}
            />
            <button
              type="submit"
              disabled={logging}
              style={{
                background: "var(--ink)", color: "var(--surface)",
                padding: "8px 16px", fontSize: "12px", fontWeight: 600,
                display: "inline-flex", alignItems: "center", gap: "6px", flexShrink: 0,
              }}
            >
              {logging ? "..." : logSuccess ? "✓ Logged" : isLoggedIn ? "Log it →" : "Log in →"}
            </button>
          </form>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {["Masala dosa", "Idli sambar", "Filter coffee", "Curd rice"].map(chip => (
              <button
                key={chip}
                onClick={() => quickLog(chip)}
                disabled={logging}
                style={{
                  padding: "6px 12px",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  fontSize: "12px",
                  color: "var(--ink)",
                }}
              >
                {chip}
              </button>
            ))}
          </div>

          {logError && (
            <div className="font-mono" style={{ fontSize: "11px", color: "var(--chili)", marginTop: "10px" }}>
              {logError}
            </div>
          )}
        </div>

        {/* Right: Today So Far Ledger Card */}
        <div className="card" style={{ padding: "22px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <span className="micro-label">{isLoggedIn ? "TODAY SO FAR" : "DAILY LEDGER"}</span>
            <span className="micro-label">{isLoggedIn ? `${total} MEALS LOGGED` : "GUEST PREVIEW"}</span>
          </div>

          <div style={{ display: "flex", alignItems: "baseline", gap: "6px", marginBottom: "14px" }}>
            <span className="font-serif" style={{ fontSize: "38px", fontWeight: 400, lineHeight: 1 }}>
              {cal.toLocaleString()}
            </span>
            <span className="font-mono" style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
              / {calGoal.toLocaleString()} kcal
            </span>
          </div>

          <div style={{ marginBottom: "16px" }}>
            <MacroBar protein={prot} carbs={carbs} fat={fat} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingBottom: "14px", borderBottom: "1px solid var(--border)", marginBottom: "12px" }}>
            {[
              { label: "Protein", val: `${prot} g` },
              { label: "Carbs",   val: `${carbs} g` },
              { label: "Fat",     val: `${fat} g` },
            ].map(row => (
              <div key={row.label} style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                <span style={{ color: "var(--text-secondary)" }}>{row.label}</span>
                <span className="font-mono" style={{ fontWeight: 500 }}>{row.val}</span>
              </div>
            ))}
          </div>

          <div className="font-serif" style={{ fontSize: "12px", fontStyle: "italic", color: "var(--text-secondary)", lineHeight: 1.5 }}>
            {!isLoggedIn
              ? "Sign in to track your daily macros, glycemic load, and personal Food Graph."
              : total === 0
              ? "Log your first meal on the left to start building your nutrition ledger."
              : `Room for ${remaining.toLocaleString()} kcal today. ${prot < 45 ? "A little more protein would balance the day." : "Protein intake is on track."}`}
          </div>
        </div>
      </section>

      {/* What's on your mind? — Classic Food-App Visual Cuisine Strip */}
      <section style={{ marginBottom: "32px" }}>
        <div className="micro-label" style={{ marginBottom: "14px" }}>WHAT'S ON YOUR MIND?</div>
        <div style={{ display: "flex", gap: "18px", overflowX: "auto", paddingBottom: "6px" }}>
          {CRAVING_STRIP.map(c => (
            <button
              key={c.id}
              onClick={() => navigate(`/recommendations?cuisine=${encodeURIComponent(c.id)}`)}
              style={{
                display: "flex", flexDirection: "column", alignItems: "center", gap: "8px",
                flexShrink: 0, cursor: "pointer",
              }}
            >
              <img
                src={cuisineImage(c.id)}
                alt={c.label}
                style={{
                  width: "76px", height: "76px", borderRadius: "50%",
                  objectFit: "cover", border: "2px solid var(--surface)",
                  boxShadow: "0 3px 12px rgba(28,26,23,0.10)",
                }}
              />
              <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink)" }}>{c.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Near you, ranked for you */}
      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "20px" }}>
          <h2 className="font-serif" style={{ fontSize: "24px", fontWeight: 400 }}>
            Near you, <em>{isLoggedIn ? "ranked for you" : "top picks"}</em>
          </h2>
          <button
            onClick={() => navigate("/recommendations")}
            className="micro-label"
            style={{ borderBottom: "1px solid var(--ink)", color: "var(--ink)", paddingBottom: "2px" }}
          >
            {restos.length} OF {restos.length} SHOWN · SEE ALL →
          </button>
        </div>

        {loading && restos.length === 0 ? (
          <div className="card" style={{ height: "260px", animation: "pulse 1.5s ease infinite" }} />
        ) : (
          <div className="grid-home-restos">
            {/* Featured #01 Restaurant Card with Food Cover Photo */}
            {featuredResto && (
              <div
                className="card"
                onClick={() => navigate(`/restaurant/${featuredResto.id}`, { state: { restaurant: featuredResto, sessionId } })}
                style={{ cursor: "pointer", padding: 0, overflow: "hidden" }}
              >
                <div style={{ position: "relative", height: "160px", width: "100%", overflow: "hidden" }}>
                  <img
                    src={cuisineImage((Array.isArray(featuredResto.cuisine_types) ? featuredResto.cuisine_types[0] : null) || featuredResto.dishes?.[0]?.cuisine_type)}
                    alt={featuredResto.name}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                  <div style={{
                    position: "absolute", inset: 0,
                    background: "linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.68) 100%)",
                  }} />
                  <div style={{ position: "absolute", top: "12px", left: "14px", right: "14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ background: "var(--botanical)", color: "#fff", padding: "4px 10px", borderRadius: "100px", fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em" }}>
                      #01 · BEST FIT FOR YOU
                    </span>
                    {featuredResto.rating && (
                      <span style={{ background: "#15803d", color: "#fff", padding: "4px 9px", borderRadius: "8px", fontSize: "12px", fontWeight: 700 }}>
                        {featuredResto.rating} ★
                      </span>
                    )}
                  </div>
                  <div style={{ position: "absolute", bottom: "12px", left: "16px", right: "16px", color: "#fff" }}>
                    <h3 className="font-serif" style={{ fontSize: "26px", fontWeight: 500, lineHeight: 1.15, marginBottom: "2px" }}>
                      {featuredResto.name}
                    </h3>
                    <div style={{ fontSize: "12px", opacity: 0.9 }}>
                      {[featuredResto.area, featuredResto.distance_km != null ? `${featuredResto.distance_km} km` : null, featuredResto.delivery_time_min ? `${featuredResto.delivery_time_min} min` : null, featuredResto.avg_cost_for_two ? `₹${featuredResto.avg_cost_for_two} for two` : null].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                </div>

                <div style={{ padding: "8px 20px 16px" }}>
                  {(featuredResto.dishes || []).slice(0, 3).map((dish, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px",
                        padding: "12px 0", borderBottom: "1px solid var(--border)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                        <DishPlate name={dish.dish_name} cuisine={dish.cuisine_type} imageUrl={dish.image_url} size={46} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                            <span className={`veg-indicator ${dish.is_veg === false ? "nonveg" : "veg"}`} />
                            <span style={{ fontSize: "14px", fontWeight: 600 }}>
                              {formatDishName(dish.dish_name)}
                            </span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                            <span className="micro-label">
                              {dish.nutrition?.calories ? `${Math.round(dish.nutrition.calories)} KCAL` : ""}
                              {dish.nutrition?.protein_g ? ` · P ${Math.round(dish.nutrition.protein_g)} G` : ""}
                            </span>
                            <GiMeter gi={dish.nutrition?.gi} />
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        {dish.price && (
                          <div className="font-mono" style={{ fontSize: "13px", fontWeight: 500, marginBottom: "2px" }}>
                            ₹{Math.round(dish.price)}
                          </div>
                        )}
                        <FitSeal compliant={dish.health_compliant} gi={dish.nutrition?.gi} />
                      </div>
                    </div>
                  ))}

                <div style={{ paddingTop: "12px", fontSize: "13px", fontWeight: 600, color: "var(--botanical)" }}>
                  See the full ranked menu →
                </div>
                </div>
              </div>
            )}

            {/* Right: Numbered 02, 03, 04 List */}
            <div>
              {secondaryRestos.map((r, idx) => (
                <div
                  key={r.id}
                  onClick={() => navigate(`/restaurant/${r.id}`, { state: { restaurant: r, sessionId } })}
                  style={{
                    display: "flex", gap: "16px", alignItems: "flex-start",
                    padding: "16px 0",
                    borderTop: idx === 0 ? "none" : "1px solid var(--border)",
                    cursor: "pointer",
                  }}
                >
                  <span className="font-serif" style={{ fontSize: "24px", fontStyle: "italic", color: "var(--saffron)", lineHeight: 1, minWidth: "30px" }}>
                    {String(idx + 2).padStart(2, "0")}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px", marginBottom: "3px" }}>
                      <span className="font-serif" style={{ fontSize: "18px", fontWeight: 500 }}>{r.name}</span>
                      {r.rating && <span className="font-mono" style={{ fontSize: "11px" }}>★ {r.rating}</span>}
                    </div>
                    <div className="micro-label" style={{ marginBottom: "10px" }}>
                      {[r.area, r.distance_km != null ? `${r.distance_km} KM` : null, r.delivery_time_min ? `${r.delivery_time_min} MIN` : null].filter(Boolean).join(" · ")}
                    </div>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {(r.dishes || []).slice(0, 2).map((d, di) => (
                        <span
                          key={di}
                          style={{
                            display: "inline-flex", alignItems: "center", gap: "6px",
                            padding: "4px 8px", border: "1px solid var(--border)", background: "var(--surface)",
                            fontSize: "11px",
                          }}
                        >
                          <span className={`veg-indicator ${d.is_veg === false ? "nonveg" : "veg"}`} />
                          <span>{formatDishName(d.dish_name)}</span>
                          {d.nutrition?.calories && (
                            <span className="font-mono" style={{ fontSize: "10px", color: "var(--text-secondary)" }}>
                              {Math.round(d.nutrition.calories)} KCAL
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
