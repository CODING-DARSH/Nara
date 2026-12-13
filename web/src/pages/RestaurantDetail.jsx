// NARA — Editorial Restaurant Detail + Sticky Order Ticket
import { useState, useEffect } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { restaurants, orders } from "../services/api";
import { useAppContext } from "../context/AppContext";
import { formatDishName } from "../utils/cuisine";
import { DishPlate, GiMeter, MacroBar } from "../components/EditorialUI";

function getDishSummary(dish) {
  if (dish.health_reasons?.length > 0) return dish.health_reasons[0];
  const n = dish.nutrition || {};
  const gi = n.gi != null ? Number(n.gi) : null;
  const cal = n.calories != null ? Number(n.calories) : null;
  const prot = n.protein_g != null ? Number(n.protein_g) : null;
  const fiber = n.fiber_g != null ? Number(n.fiber_g) : null;

  if (!dish.health_compliant) {
    if (dish.cuisine_type === "dessert" && gi != null && gi >= 70) {
      return `Sweet dessert · high GI (${Math.round(gi)}), best in small portions.`;
    }
    if (gi != null && gi >= 70) {
      return `High GI (${Math.round(gi)}) — causes faster blood sugar rise.`;
    }
    if (cal != null && cal > 600) {
      return `Calorie-dense (${Math.round(cal)} kcal) — pair with lighter sides.`;
    }
    return "Moderate nutritional fit — enjoy mindfully.";
  }

  if (dish.cuisine_type === "beverage" && cal != null && cal < 80) {
    return `Light & refreshing (${Math.round(cal)} kcal${gi != null ? `, GI ${Math.round(gi)}` : ""}).`;
  }
  if (prot != null && prot >= 15) {
    return `High protein (${Math.round(prot)}g) · steady energy.`;
  }
  if (fiber != null && fiber >= 5 && gi != null && gi <= 55) {
    return `High fiber (${Math.round(fiber)}g) · low GI (${Math.round(gi)}).`;
  }
  if (gi != null && gi <= 45 && cal != null && cal <= 250) {
    return `Low GI (${Math.round(gi)}) · light ${Math.round(cal)} kcal.`;
  }
  if (gi != null && gi <= 55) {
    return `Low GI (${Math.round(gi)}) · steady glucose release.`;
  }
  if (gi != null) {
    return `Moderate GI (${Math.round(gi)}) · fits within daily targets.`;
  }
  return "Good everyday option.";
}

function MenuRow({ dish, rankLabel, cartQuantity, onAdd, onRemove, adding }) {
  const n = dish.nutrition || {};
  const reason = getDishSummary(dish);

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "48px 1fr auto auto",
      gap: "14px",
      alignItems: "center",
      padding: "16px 0",
      borderBottom: "1px solid var(--border)",
    }}>
      <DishPlate name={dish.dish_name} cuisine={dish.cuisine_type} imageUrl={dish.image_url} size={48} />

      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "3px" }}>
          <span className={`veg-indicator ${dish.is_veg === false ? "nonveg" : "veg"}`} />
          <span style={{ fontSize: "14px", fontWeight: 600 }}>
            {formatDishName(dish.dish_name)}
          </span>
        </div>
        <div className="font-serif" style={{ fontSize: "12px", fontStyle: "italic", color: "var(--text-secondary)", marginBottom: "6px" }}>
          {reason}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span className="micro-label">
            {n.calories ? `${Math.round(n.calories)} KCAL` : ""}
            {n.protein_g ? ` · P ${Math.round(n.protein_g)} G` : ""}
          </span>
          <GiMeter gi={n.gi} />
        </div>
      </div>

      <div className="font-mono" style={{ fontSize: "13px", fontWeight: 500, textAlign: "right" }}>
        {dish.price ? `₹${Math.round(dish.price)}` : ""}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        {cartQuantity > 0 && (
          <button
            onClick={onRemove}
            disabled={adding}
            title="Remove item"
            style={{
              padding: "6px 9px",
              border: "1px solid var(--ink)",
              background: "var(--surface)",
              fontSize: "12px",
            }}
          >
            −
          </button>
        )}
        <button
          onClick={onAdd}
          disabled={adding}
          style={{
            padding: "6px 12px",
            border: "1px solid var(--ink)",
            background: cartQuantity ? "var(--ink)" : "var(--surface)",
            color: cartQuantity ? "var(--surface)" : "var(--ink)",
            fontSize: "12px",
            fontWeight: 600,
            opacity: adding ? 0.5 : 1,
          }}
        >
          {cartQuantity ? `×${cartQuantity} +` : "Add +"}
        </button>
      </div>
    </div>
  );
}

export default function RestaurantDetail() {
  const { restaurantId } = useParams();
  const { state }        = useLocation();
  const navigate         = useNavigate();
  const { notifyMealLogged } = useAppContext();

  const navRestaurant = state?.restaurant || null;
  const sessionId     = state?.sessionId || null;

  const [menuData, setMenuData] = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);

  const [cartItems,     setCartItems]     = useState({});
  const [addingDish,    setAddingDish]    = useState(null);
  const [cartConflict,  setCartConflict]  = useState(null);
  const [checkingOut,   setCheckingOut]   = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutDone,  setCheckoutDone]  = useState(false);
  const [vegOnly,       setVegOnly]       = useState(false);
  const [menuQuery,     setMenuQuery]     = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await restaurants.getMenu(restaurantId);
        if (!cancelled) setMenuData(data);
      } catch (e) {
        if (!cancelled) setError(e.message || "Could not load menu");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [restaurantId]);

  useEffect(() => {
    let cancelled = false;
    async function loadCart() {
      if (!localStorage.getItem("nara_token")) return;
      try {
        const { cart, items } = await orders.getCart();
        if (cancelled) return;
        if (cart && cart.restaurant_id === restaurantId) {
          const map = {};
          items.forEach(i => { map[i.dish_name] = i.quantity; });
          setCartItems(map);
        } else if (cart) {
          setCartConflict({
            message: "You have an open cart from another restaurant.",
            existing_restaurant_id: cart.restaurant_id,
          });
        }
      } catch {}
    }
    loadCart();
    return () => { cancelled = true; };
  }, [restaurantId]);

  async function handleAdd(dish) {
    if (!localStorage.getItem("nara_token")) {
      navigate("/login");
      return;
    }
    setAddingDish(dish.dish_name);
    setCartConflict(null);
    setCheckoutDone(false);
    try {
      const { items } = await orders.addCartItem(restaurantId, dish.dish_name, dish.cuisine_type, 1, sessionId);
      const map = {};
      items.forEach(i => { map[i.dish_name] = i.quantity; });
      setCartItems(map);
    } catch (e) {
      if (e.status === 409) setCartConflict(e.body);
    } finally {
      setAddingDish(null);
    }
  }

  async function handleRemove(dish) {
    setAddingDish(dish.dish_name);
    try {
      const { items } = await orders.removeCartItem(dish.dish_name);
      const map = {};
      (items || []).forEach(i => { map[i.dish_name] = i.quantity; });
      setCartItems(map);
    } catch {}
    finally { setAddingDish(null); }
  }

  async function handleClearOtherCart() {
    await orders.clearCart().catch(() => {});
    setCartConflict(null);
  }

  async function handleCheckout() {
    setCheckingOut(true);
    setCheckoutError("");
    try {
      await orders.checkout();
      setCheckoutDone(true);
      setCartItems({});
      await notifyMealLogged();
    } catch (e) {
      setCheckoutError(e.message || "Couldn't place order");
    } finally {
      setCheckingOut(false);
    }
  }

  const restaurant = menuData?.restaurant || navRestaurant;
  const menu       = menuData?.menu || [];
  const filteredMenu = menu.filter(d => {
    if (vegOnly && d.is_veg === false) return false;
    if (menuQuery.trim() && !formatDishName(d.dish_name).toLowerCase().includes(menuQuery.trim().toLowerCase())) return false;
    return true;
  });

  const bestForYou = filteredMenu.filter(d => d.health_compliant);
  const secondThought = filteredMenu.filter(d => !d.health_compliant);
  const fitPct = menu.length > 0 ? Math.round((menu.filter(d => d.health_compliant).length / menu.length) * 100) : 0;

  const cartEntries = menu.filter(d => (cartItems[d.dish_name] || 0) > 0);
  const cartCount   = Object.values(cartItems).reduce((a, b) => a + b, 0);
  const cartTotal   = cartEntries.reduce((sum, d) => sum + (cartItems[d.dish_name] || 0) * (d.price || 0), 0);
  const cartCal     = cartEntries.reduce((sum, d) => sum + (cartItems[d.dish_name] || 0) * (d.nutrition?.calories || 0), 0);
  const cartProt    = cartEntries.reduce((sum, d) => sum + (cartItems[d.dish_name] || 0) * (d.nutrition?.protein_g || 0), 0);
  const cartCarbs   = cartEntries.reduce((sum, d) => sum + (cartItems[d.dish_name] || 0) * (d.nutrition?.carbs_g || 0), 0);
  const cartFat     = cartEntries.reduce((sum, d) => sum + (cartItems[d.dish_name] || 0) * (d.nutrition?.fat_g || 0), 0);

  if (loading) {
    return (
      <div className="page">
        <button onClick={() => navigate(-1)} className="micro-label" style={{ marginBottom: "16px" }}>← BACK</button>
        <div className="card" style={{ height: "140px", marginBottom: "20px", animation: "pulse 1.5s ease infinite" }} />
        <div className="card" style={{ height: "280px", animation: "pulse 1.5s ease infinite" }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="page" style={{ textAlign: "center", paddingTop: "80px" }}>
        <div className="font-serif" style={{ fontSize: "24px", marginBottom: "8px" }}>Couldn't load menu</div>
        <div className="micro-label" style={{ marginBottom: "20px" }}>{error}</div>
        <button onClick={() => navigate(-1)} className="btn-secondary" style={{ width: "auto" }}>← Go back</button>
      </div>
    );
  }

  return (
    <div className="page">
      {/* Breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
        <button onClick={() => navigate("/recommendations")} className="micro-label">DISCOVER</button>
        <span className="micro-label">/</span>
        {restaurant?.area && (
          <>
            <span className="micro-label">{restaurant.area}</span>
            <span className="micro-label">/</span>
          </>
        )}
        <span className="micro-label" style={{ color: "var(--ink)" }}>{restaurant?.name}</span>
      </div>

      {/* Editorial Header + 2x2 Stat Box */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "24px", marginBottom: "20px" }}>
        <div>
          <h1 className="font-serif" style={{ fontSize: "clamp(32px, 4.5vw, 44px)", fontWeight: 400, lineHeight: 1.08, marginBottom: "6px" }}>
            {restaurant?.name}
          </h1>
          <div className="font-serif" style={{ fontSize: "14px", fontStyle: "italic", color: "var(--text-secondary)" }}>
            {(Array.isArray(restaurant?.cuisine_types) ? restaurant.cuisine_types : []).map(c => c.replace(/_/g, " ")).join(" / ") || "Fresh Kitchen"}
          </div>
        </div>

        {/* 2x2 Bordered Stat Table */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", border: "1px solid var(--border)", background: "var(--surface)", minWidth: "240px" }}>
          <div style={{ padding: "10px 14px", borderRight: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
            <div className="micro-label">RATING</div>
            <div className="font-mono" style={{ fontSize: "15px", fontWeight: 500, marginTop: "2px" }}>{restaurant?.rating ? `${restaurant.rating} ★` : "—"}</div>
          </div>
          <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)" }}>
            <div className="micro-label">DISTANCE</div>
            <div className="font-mono" style={{ fontSize: "15px", fontWeight: 500, marginTop: "2px" }}>{navRestaurant?.distance_km != null ? `${navRestaurant.distance_km} km` : "Nearby"}</div>
          </div>
          <div style={{ padding: "10px 14px", borderRight: "1px solid var(--border)" }}>
            <div className="micro-label">DELIVERY</div>
            <div className="font-mono" style={{ fontSize: "15px", fontWeight: 500, marginTop: "2px" }}>{restaurant?.delivery_time_min ? `${restaurant.delivery_time_min} min` : "30 min"}</div>
          </div>
          <div style={{ padding: "10px 14px" }}>
            <div className="micro-label">FOR TWO</div>
            <div className="font-mono" style={{ fontSize: "15px", fontWeight: 500, marginTop: "2px" }}>{restaurant?.avg_cost_for_two ? `₹${restaurant.avg_cost_for_two}` : "—"}</div>
          </div>
        </div>
      </div>

      {/* Profile Fit Bar */}
      <div style={{ display: "flex", alignItems: "center", gap: "16px", padding: "12px 0", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", marginBottom: "28px", flexWrap: "wrap" }}>
        <span className="font-serif" style={{ fontSize: "13px", fontStyle: "italic", whiteSpace: "nowrap" }}>
          {bestForYou.length} of {menu.length} dishes suit your profile
        </span>
        <div style={{ flex: 1, minWidth: "120px", height: "4px", background: "var(--surface-2)" }}>
          <div style={{ width: `${fitPct}%`, height: "100%", background: "var(--botanical)" }} />
        </div>
        <span className="micro-label">RANKED BY FIT</span>
      </div>

      {cartConflict && (
        <div className="card-flat" style={{ borderColor: "var(--saffron)", marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
          <span style={{ fontSize: "13px" }}>{cartConflict.message}</span>
          <button onClick={handleClearOtherCart} className="micro-label" style={{ color: "var(--chili)", borderBottom: "1px solid var(--chili)" }}>
            CLEAR OTHER CART
          </button>
        </div>
      )}

      {/* Menu Search + Veg Only Filter */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center", marginBottom: "22px" }}>
        <div style={{ flex: "1 1 220px", display: "flex", alignItems: "center", gap: "8px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "100px", padding: "8px 14px" }}>
          <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>🔍</span>
          <input
            style={{ flex: 1, fontSize: "13px" }}
            placeholder="Search menu..."
            value={menuQuery}
            onChange={e => setMenuQuery(e.target.value)}
          />
          {menuQuery && (
            <button onClick={() => setMenuQuery("")} style={{ fontSize: "12px", color: "var(--text-secondary)" }}>✕</button>
          )}
        </div>
        <button
          onClick={() => setVegOnly(v => !v)}
          style={{
            display: "inline-flex", alignItems: "center", gap: "8px",
            padding: "8px 14px", borderRadius: "100px",
            background: vegOnly ? "var(--brand-soft)" : "var(--surface)",
            border: `1px solid ${vegOnly ? "var(--botanical)" : "var(--border)"}`,
            color: vegOnly ? "var(--botanical)" : "var(--ink)",
            fontSize: "12px", fontWeight: 600,
          }}
        >
          <span className="veg-indicator veg" />
          Veg only
        </button>
      </div>

      {/* 2-Column Menu + Order Ticket */}
      <div className="grid-menu-ticket">
        <div>
          {bestForYou.length > 0 && (
            <div style={{ marginBottom: "28px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: "8px", borderBottom: "1px solid var(--ink)" }}>
                <h2 className="font-serif" style={{ fontSize: "20px", fontWeight: 500 }}>Best for you</h2>
                <span className="micro-label">{bestForYou.length} DISHES</span>
              </div>
              {bestForYou.map((dish, i) => (
                <MenuRow
                  key={dish.dish_name}
                  dish={dish}
                  rankLabel={String(i + 1)}
                  cartQuantity={cartItems[dish.dish_name] || 0}
                  adding={addingDish === dish.dish_name}
                  onAdd={() => handleAdd(dish)}
                  onRemove={() => handleRemove(dish)}
                />
              ))}
            </div>
          )}

          {secondThought.length > 0 && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: "8px", borderBottom: "1px solid var(--ink)" }}>
                <h2 className="font-serif" style={{ fontSize: "20px", fontWeight: 500 }}>Worth a second thought</h2>
                <span className="micro-label">{secondThought.length} DISHES</span>
              </div>
              {secondThought.map((dish) => (
                <MenuRow
                  key={dish.dish_name}
                  dish={dish}
                  rankLabel="—"
                  cartQuantity={cartItems[dish.dish_name] || 0}
                  adding={addingDish === dish.dish_name}
                  onAdd={() => handleAdd(dish)}
                  onRemove={() => handleRemove(dish)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right: Sticky Order Ticket */}
        <aside style={{ position: "sticky", top: "84px" }}>
          <div className="card" style={{ padding: "22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <span className="micro-label">YOUR ORDER</span>
              <span className="micro-label">{cartCount} {cartCount === 1 ? "ITEM" : "ITEMS"}</span>
            </div>

            {checkoutDone ? (
              <div style={{ padding: "20px 0", textAlign: "center" }}>
                <div className="font-serif" style={{ fontSize: "20px", color: "var(--botanical)", marginBottom: "6px" }}>✓ Order placed</div>
                <div className="font-serif" style={{ fontSize: "13px", fontStyle: "italic", color: "var(--text-secondary)" }}>
                  Your Food Graph and recommendations have been updated.
                </div>
              </div>
            ) : cartCount === 0 ? (
              <div className="font-serif" style={{ fontSize: "13px", fontStyle: "italic", color: "var(--text-secondary)", padding: "16px 0" }}>
                Add dishes from the menu to preview your order's nutrition impact and place an order.
              </div>
            ) : (
              <>
                <div style={{ borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--ink)", padding: "10px 0", marginBottom: "12px" }}>
                  {cartEntries.map(d => (
                    <div key={d.dish_name} style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", padding: "5px 0" }}>
                      <span>{formatDishName(d.dish_name)} ×{cartItems[d.dish_name]}</span>
                      <span className="font-mono">₹{Math.round((d.price || 0) * cartItems[d.dish_name])}</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "16px" }}>
                  <span className="font-serif" style={{ fontSize: "16px", fontWeight: 500 }}>Total</span>
                  <span className="font-mono" style={{ fontSize: "16px", fontWeight: 500 }}>₹{Math.round(cartTotal)}</span>
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <div className="micro-label" style={{ marginBottom: "6px" }}>THIS ORDER ADDS</div>
                  <div style={{ marginBottom: "6px" }}>
                    <MacroBar protein={cartProt} carbs={cartCarbs} fat={cartFat} />
                  </div>
                  <div className="font-mono" style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                    {Math.round(cartCal)} kcal · P {Math.round(cartProt)} g
                  </div>
                </div>

                {checkoutError && (
                  <div className="font-mono" style={{ fontSize: "11px", color: "var(--chili)", marginBottom: "10px" }}>
                    {checkoutError}
                  </div>
                )}

                <button
                  className="btn-primary"
                  onClick={handleCheckout}
                  disabled={checkingOut}
                >
                  {checkingOut ? "Placing order..." : `Place order · ₹${Math.round(cartTotal)}`}
                </button>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
