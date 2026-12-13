// NARA — Editorial Discover Page (Restaurant Cards with Plates & GI Meters)
import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { recommendations } from "../services/api";
import { useFoodGraphVersion } from "../context/AppContext";
import { formatDishName, cuisineImage } from "../utils/cuisine";
import { DishPlate, GiMeter, FitSeal } from "../components/EditorialUI";

const OCCASIONS = [
  { id: null,        label: "For You"   },
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch",     label: "Lunch"     },
  { id: "snack",     label: "Snack"     },
  { id: "dinner",    label: "Dinner"    },
];

const DEFAULT_LOCATION = { lat: 12.9716, lng: 77.5946 };

function RestaurantCard({ restaurant, topDishes, index, onClick }) {
  const cuisines = Array.isArray(restaurant.cuisine_types)
    ? restaurant.cuisine_types
    : Object.keys(restaurant.cuisine_types || {});

  const chips = topDishes.slice(0, 3);
  const metaParts = [
    restaurant.area,
    restaurant.distance_km != null ? `${restaurant.distance_km} KM` : null,
    restaurant.delivery_time_min ? `${restaurant.delivery_time_min} MIN` : null,
    restaurant.avg_cost_for_two ? `₹${restaurant.avg_cost_for_two} FOR TWO` : null,
  ].filter(Boolean);

  return (
    <div
      onClick={onClick}
      className="card"
      style={{
        cursor: "pointer",
        padding: 0,
        overflow: "hidden",
        animation: `fadeUp 0.25s ease ${index * 0.03}s both`,
      }}
    >
      <div style={{ position: "relative", height: "144px", width: "100%", overflow: "hidden" }}>
        <img
          src={cuisineImage(cuisines[0] || topDishes[0]?.cuisine_type)}
          alt={restaurant.name}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(180deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.68) 100%)",
        }} />
        <div style={{ position: "absolute", top: "10px", left: "12px", right: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ background: "rgba(255,255,255,0.92)", color: "var(--ink)", padding: "3px 9px", borderRadius: "100px", fontSize: "11px", fontWeight: 600 }}>
            {restaurant.delivery_time_min ? `${restaurant.delivery_time_min} min` : "30 min"}
          </span>
          {restaurant.rating && (
            <span style={{ background: "#15803d", color: "#fff", padding: "3px 8px", borderRadius: "8px", fontSize: "11px", fontWeight: 700 }}>
              {restaurant.rating} ★
            </span>
          )}
        </div>
        <div style={{ position: "absolute", bottom: "10px", left: "14px", right: "14px", color: "#fff" }}>
          <h3 className="font-serif" style={{ fontSize: "21px", fontWeight: 500, lineHeight: 1.15, marginBottom: "2px" }}>
            {restaurant.name}
          </h3>
          <div style={{ fontSize: "11px", opacity: 0.9 }}>
            {metaParts.join(" · ")}
          </div>
        </div>
      </div>

      <div style={{ padding: "6px 18px 16px" }}>
        {chips.length > 0 && (
          <div>
            {chips.map((dish, i) => (
              <div
                key={i}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px",
                  padding: "11px 0", borderBottom: "1px solid var(--border)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                  <DishPlate name={dish.dish_name} cuisine={dish.cuisine_type} imageUrl={dish.image_url} size={42} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "3px" }}>
                      <span className={`veg-indicator ${dish.is_veg === false ? "nonveg" : "veg"}`} />
                      <span style={{ fontSize: "13px", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {formatDishName(dish.dish_name)}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      {dish.nutrition?.calories && (
                        <span className="micro-label">{Math.round(dish.nutrition.calories)} KCAL</span>
                      )}
                      <GiMeter gi={dish.nutrition?.gi} />
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  {dish.price && (
                    <div className="font-mono" style={{ fontSize: "12px", fontWeight: 500 }}>
                      ₹{Math.round(dish.price)}
                    </div>
                  )}
                  <FitSeal compliant={dish.health_compliant} gi={dish.nutrition?.gi} />
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ paddingTop: "12px", fontSize: "12px", fontWeight: 600, color: "var(--botanical)" }}>
          See the full ranked menu →
        </div>
      </div>
    </div>
  );
}

export default function Recommendations() {
  const navigate     = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const graphVersion = useFoodGraphVersion();
  const [occasion,  setOccasion]  = useState(null);
  const [cuisine,   setCuisine]   = useState(() => searchParams.get("cuisine") || null);
  const [vegOnly,   setVegOnly]   = useState(false);
  const [search,    setSearch]    = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [data,      setData]      = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [location,  setLocation]  = useState(null);
  const [locState,  setLocState]  = useState("pending");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const paramC = searchParams.get("cuisine") || null;
    if (paramC !== cuisine) setCuisine(paramC);
  }, [searchParams]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocation(DEFAULT_LOCATION);
      setLocState("fallback");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocState("ok");
      },
      () => {
        setLocation(DEFAULT_LOCATION);
        setLocState("fallback");
      },
      { timeout: 5000 }
    );
  }, []);

  const loadRecommendations = useCallback(async (isCancelled) => {
    if (locState === "pending" || !location) return;
    setLoading(true);
    try {
      const result = await recommendations.getWithRestaurants(
        location.lat, location.lng, occasion, 20,
        { cuisine, vegOnly, q: debouncedQ }
      );
      if (!isCancelled()) setData(result);
    } catch {
      if (!isCancelled()) setData(null);
    } finally {
      if (!isCancelled()) setLoading(false);
    }
  }, [occasion, cuisine, vegOnly, debouncedQ, location, locState]);

  useEffect(() => {
    if (locState === "pending") return;
    let cancelled = false;
    loadRecommendations(() => cancelled);
    return () => { cancelled = true; };
  }, [loadRecommendations, graphVersion, refreshKey, locState]);

  const restaurantList = (() => {
    if (Array.isArray(data?.restaurants) && data.restaurants.length > 0) {
      const seenIds = new Set();
      return data.restaurants
        .filter(r => r?.id && !seenIds.has(r.id) && (seenIds.add(r.id), true))
        .map(r => ({ restaurant: r, dishes: r.dishes || [] }));
    }
    return [];
  })();

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "16px", paddingBottom: "18px", borderBottom: "1px solid var(--border)", marginBottom: "20px" }}>
        <div>
          <div className="micro-label" style={{ marginBottom: "6px" }}>
            {locState === "ok" ? "NEAR YOUR LOCATION" : "BENGALURU · CURATED LIST"}
          </div>
          <h1 className="font-serif" style={{ fontSize: "34px", fontWeight: 400, lineHeight: 1.1 }}>
            Discover <em>restaurants</em>
          </h1>
        </div>

        <button
          onClick={() => setRefreshKey(k => k + 1)}
          disabled={loading}
          style={{
            padding: "8px 16px",
            border: "1px solid var(--ink)",
            background: "var(--surface)",
            fontSize: "12px",
            fontWeight: 600,
            opacity: loading ? 0.5 : 1,
          }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Search + Veg-Only + Cuisine Filter Bar */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center", marginBottom: "16px" }}>
        <div style={{ flex: "1 1 240px", display: "flex", alignItems: "center", gap: "8px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "100px", padding: "9px 16px" }}>
          <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>🔍</span>
          <input
            style={{ flex: 1, fontSize: "13px" }}
            placeholder="Search restaurants or dishes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")} style={{ fontSize: "12px", color: "var(--text-secondary)" }}>✕</button>
          )}
        </div>

        <button
          onClick={() => setVegOnly(v => !v)}
          style={{
            display: "inline-flex", alignItems: "center", gap: "8px",
            padding: "9px 16px", borderRadius: "100px",
            background: vegOnly ? "var(--brand-soft)" : "var(--surface)",
            border: `1px solid ${vegOnly ? "var(--botanical)" : "var(--border)"}`,
            color: vegOnly ? "var(--botanical)" : "var(--ink)",
            fontSize: "13px", fontWeight: 600,
          }}
        >
          <span className="veg-indicator veg" />
          Veg only
        </button>

        {cuisine && (
          <button
            onClick={() => {
              setCuisine(null);
              setSearchParams({});
            }}
            style={{
              display: "inline-flex", alignItems: "center", gap: "6px",
              padding: "9px 14px", borderRadius: "100px",
              background: "var(--ink)", color: "var(--surface)",
              fontSize: "12px", fontWeight: 600, textTransform: "capitalize",
            }}
          >
            {cuisine.replace(/_/g, " ")} ✕
          </button>
        )}
      </div>

      {/* Food-app occasion pill tabs */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "24px" }}>
        {OCCASIONS.map((o) => {
          const active = occasion === o.id;
          return (
            <button
              key={o.label}
              onClick={() => setOccasion(o.id)}
              style={{
                padding: "8px 18px",
                borderRadius: "100px",
                background: active ? "var(--botanical)" : "var(--surface)",
                color: active ? "#ffffff" : "var(--ink)",
                border: `1px solid ${active ? "var(--botanical)" : "var(--border)"}`,
                fontSize: "13px",
                fontWeight: active ? 600 : 500,
              }}
            >
              {o.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid-restaurants">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card" style={{ height: "240px", animation: "pulse 1.5s ease infinite" }} />
          ))}
        </div>
      ) : restaurantList.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "48px 24px" }}>
          <div className="font-serif" style={{ fontSize: "20px", marginBottom: "6px" }}>No restaurants matched</div>
          <div className="micro-label">Try another occasion tab or refresh</div>
        </div>
      ) : (
        <div className="grid-restaurants">
          {restaurantList.map(({ restaurant, dishes }, i) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              topDishes={dishes}
              index={i}
              onClick={() => navigate(`/restaurant/${restaurant.id}`, {
                state: { restaurant, sessionId: data?.session_id || null }
              })}
            />
          ))}
        </div>
      )}
    </div>
  );
}
