// NARA — Editorial Food Graph Page (matches reference design)
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { user } from "../services/api";
import { useFoodGraphVersion } from "../context/AppContext";
import { formatDishName } from "../utils/cuisine";
import { DishPlate, GiMeter } from "../components/EditorialUI";

function SeverityMeter({ severity }) {
  const filled = severity === "high" ? 3 : severity === "medium" ? 2 : 1;
  return (
    <span style={{ display: "inline-flex", gap: "3px", alignItems: "center" }}>
      {[1, 2, 3].map(i => (
        <span
          key={i}
          style={{
            width: "7px",
            height: "7px",
            border: "1px solid var(--ink)",
            background: i <= filled ? "var(--ink)" : "transparent",
          }}
        />
      ))}
    </span>
  );
}

export default function FoodGraph() {
  const navigate     = useNavigate();
  const graphVersion = useFoodGraphVersion();
  const [graph,   setGraph]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [period,  setPeriod]  = useState("7d");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    user.getFoodGraph()
      .then(g => { if (!cancelled) setGraph(g); })
      .catch(() => { if (!cancelled) setGraph(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [graphVersion]);

  if (loading && !graph) {
    return (
      <div className="page" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60dvh" }}>
        <span className="spinner" />
      </div>
    );
  }

  if (!graph || graph.total_meals_logged === 0) {
    return (
      <div className="page" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "65dvh", textAlign: "center" }}>
        <div className="card" style={{ maxWidth: "420px", padding: "36px 28px" }}>
          <div className="micro-label" style={{ marginBottom: "8px" }}>FOOD GRAPH</div>
          <h1 className="font-serif" style={{ fontSize: "28px", fontWeight: 400, marginBottom: "10px" }}>
            Your ledger is <em>empty</em>
          </h1>
          <p className="font-serif" style={{ fontSize: "14px", fontStyle: "italic", color: "var(--text-secondary)", marginBottom: "24px" }}>
            Log a meal or place an order to see your calories, glycemic index, cuisine affinity, and nutritional gaps.
          </p>
          <button className="btn-primary" onClick={() => navigate("/log")}>
            Log your first meal →
          </button>
        </div>
      </div>
    );
  }

  const data = period === "24h" ? graph.last_24h : period === "7d" ? graph.last_7d : graph.last_30d;
  const divisor = period === "24h" ? 1 : period === "7d" ? 7 : 30;
  const calGoal = 1800;

  const cal   = Math.round((data?.calories_kcal || 0) / divisor);
  const prot  = Math.round((data?.protein_g || 0) / divisor);
  const carbs = Math.round((data?.carbs_g || 0) / divisor);
  const fat   = Math.round((data?.fat_g || 0) / divisor);
  const gi    = Math.round(data?.glycemic_index || 54);
  const gl    = Math.round((data?.glycemic_load || 0) / divisor);

  const calPct = Math.min(100, Math.round((cal / calGoal) * 100));
  const cuisineAffinity = graph.cuisine_affinity || {};
  const topCuisines     = Object.entries(cuisineAffinity).sort(([, a], [, b]) => b - a).slice(0, 5);
  const gaps            = graph.nutritional_gaps || [];
  const topDishes       = graph.top_dishes || [];

  return (
    <div className="page">
      {/* Header + Segmented 24h | 7d | 30d */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px", paddingBottom: "18px", borderBottom: "1px solid var(--border)", marginBottom: "28px" }}>
        <div>
          <div className="micro-label" style={{ marginBottom: "6px" }}>
            PAST {period.toUpperCase()} · {graph.total_meals_logged} MEALS LOGGED
          </div>
          <h1 className="font-serif" style={{ fontSize: "clamp(32px, 4vw, 42px)", fontWeight: 400, lineHeight: 1.08 }}>
            Your <em>Food Graph</em>
          </h1>
        </div>

        <div style={{ display: "inline-flex", border: "1px solid var(--ink)", background: "var(--surface)" }}>
          {["24h", "7d", "30d"].map((p, idx) => {
            const active = period === p;
            return (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className="font-mono"
                style={{
                  padding: "7px 14px",
                  fontSize: "11px",
                  background: active ? "var(--ink)" : "transparent",
                  color: active ? "var(--surface)" : "var(--ink)",
                  borderRight: idx < 2 ? "1px solid var(--ink)" : "none",
                }}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid-graph">
        {/* Left: Energy Ring Card + Most Logged */}
        <div>
          <div className="card" style={{ padding: "24px", marginBottom: "28px" }}>
            <div className="micro-label" style={{ marginBottom: "18px" }}>
              ENERGY · {period === "24h" ? "TODAY" : "DAILY AVERAGE"}
            </div>

            {/* Conic-gradient Ring */}
            <div style={{ display: "flex", justifyContent: "center", marginBottom: "24px" }}>
              <div
                style={{
                  width: "168px",
                  height: "168px",
                  borderRadius: "50%",
                  background: `conic-gradient(var(--botanical) 0% ${calPct}%, var(--surface-2) ${calPct}% 100%)`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <div
                  style={{
                    width: "136px",
                    height: "136px",
                    borderRadius: "50%",
                    background: "var(--surface)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <span className="font-serif" style={{ fontSize: "30px", fontWeight: 400, lineHeight: 1 }}>
                    {cal.toLocaleString()}
                  </span>
                  <span className="micro-label" style={{ marginTop: "6px" }}>
                    KCAL / GOAL {calGoal.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Macro Progress Bars */}
            {[
              { label: "Protein", val: prot,  goal: 70 },
              { label: "Carbs",   val: carbs, goal: 220 },
              { label: "Fat",     val: fat,   goal: 65 },
            ].map(m => (
              <div key={m.label} style={{ marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "5px" }}>
                  <span>{m.label}</span>
                  <span className="font-mono">{m.val} / {m.goal} g</span>
                </div>
                <div style={{ height: "4px", background: "var(--surface-2)" }}>
                  <div style={{ height: "100%", width: `${Math.min(100, (m.val / m.goal) * 100)}%`, background: "var(--ink)" }} />
                </div>
              </div>
            ))}

            {/* Avg GI + Glycemic Load */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", paddingTop: "14px", marginTop: "14px", borderTop: "1px solid var(--border)" }}>
              <div>
                <div className="micro-label" style={{ marginBottom: "6px" }}>AVG GLYCEMIC INDEX</div>
                <GiMeter gi={gi} />
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="micro-label" style={{ marginBottom: "2px" }}>GLYCEMIC LOAD / DAY</div>
                <span className="font-serif" style={{ fontSize: "22px" }}>{gl}</span>
              </div>
            </div>
          </div>

          {/* Most Logged */}
          {topDishes.length > 0 && (
            <div>
              <h2 className="font-serif" style={{ fontSize: "20px", fontWeight: 400, paddingBottom: "10px", borderBottom: "1px solid var(--ink)", marginBottom: "4px" }}>
                Most logged
              </h2>
              {topDishes.slice(0, 5).map((d, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <DishPlate name={d.dish} size={36} />
                    <span style={{ fontSize: "14px", fontWeight: 500 }}>{formatDishName(d.dish)}</span>
                  </div>
                  <span className="font-mono" style={{ fontSize: "12px", color: "var(--text-secondary)" }}>×{d.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Cuisine Affinity + Nutritional Gaps */}
        <div>
          <div style={{ marginBottom: "32px" }}>
            <h2 className="font-serif" style={{ fontSize: "20px", fontWeight: 400, paddingBottom: "10px", borderBottom: "1px solid var(--ink)", marginBottom: "16px" }}>
              Cuisine affinity
            </h2>
            {topCuisines.length === 0 ? (
              <div className="font-serif" style={{ fontSize: "13px", fontStyle: "italic", color: "var(--text-secondary)" }}>
                Log more meals to surface your cuisine preferences.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {topCuisines.map(([cuisine, score]) => (
                  <div key={cuisine}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "5px" }}>
                      <span style={{ textTransform: "capitalize" }}>{cuisine.replace(/_/g, " ")}</span>
                      <span className="font-mono" style={{ fontSize: "11px" }}>{Math.round(score * 100)}%</span>
                    </div>
                    <div style={{ height: "5px", background: "var(--surface-2)" }}>
                      <div style={{ height: "100%", width: `${Math.min(100, Math.round(score * 100))}%`, background: "var(--ink)" }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="font-serif" style={{ fontSize: "20px", fontWeight: 400, paddingBottom: "10px", borderBottom: "1px solid var(--ink)", marginBottom: "6px" }}>
              Nutritional gaps
            </h2>
            {gaps.length === 0 ? (
              <div className="font-serif" style={{ fontSize: "13px", fontStyle: "italic", color: "var(--text-secondary)", paddingTop: "10px" }}>
                No major nutritional gaps detected right now.
              </div>
            ) : (
              gaps.map((g, i) => (
                <div key={i} style={{ padding: "14px 0", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                    <span style={{ fontSize: "14px", fontWeight: 600, textTransform: "capitalize" }}>
                      {g.nutrient?.replace(/_/g, " ")}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span className="micro-label">{g.severity}</span>
                      <SeverityMeter severity={g.severity} />
                    </div>
                  </div>
                  {g.hint && (
                    <div className="font-serif" style={{ fontSize: "12px", fontStyle: "italic", color: "var(--text-secondary)" }}>
                      {g.hint}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
