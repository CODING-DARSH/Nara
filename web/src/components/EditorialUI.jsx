import { useState } from "react";
import { cuisineEmoji, cuisineGradient, dishImage, formatDishName } from "../utils/cuisine";

export function DishPlate({ name, cuisine, imageUrl, size = 48 }) {
  const [imgErr, setImgErr] = useState(false);
  const src = imageUrl || dishImage(name, cuisine);
  return (
    <div
      className="dish-plate"
      style={{
        width:      `${size}px`,
        height:     `${size}px`,
        background: cuisineGradient(cuisine),
        fontSize:   `${Math.round(size * 0.42)}px`,
      }}
    >
      {!imgErr && src ? (
        <img
          src={src}
          alt={formatDishName(name)}
          onError={() => setImgErr(true)}
        />
      ) : (
        cuisineEmoji(cuisine)
      )}
    </div>
  );
}

export function GiMeter({ gi, showLabel = true }) {
  if (gi == null || Number.isNaN(Number(gi))) return null;
  const val = Math.max(0, Math.min(100, Math.round(Number(gi))));
  return (
    <span className="gi-meter-wrap">
      <span className="gi-meter" title={`Glycemic Index ${val}`}>
        <span className="gi-marker" style={{ left: `${val}%` }} />
      </span>
      {showLabel && (
        <span className="font-mono" style={{ fontSize: "10px", color: "var(--text-secondary)" }}>
          GI {val}
        </span>
      )}
    </span>
  );
}

export function MacroBar({ protein = 0, carbs = 0, fat = 0 }) {
  const p = Math.max(0, Number(protein) || 0);
  const c = Math.max(0, Number(carbs) || 0);
  const f = Math.max(0, Number(fat) || 0);
  const total = p + c + f;
  if (total <= 0) {
    return (
      <div className="macro-bar" style={{ borderRadius: "100px" }}>
        <div style={{ width: "33%", background: "var(--botanical)", opacity: 0.35 }} />
        <div style={{ width: "45%", background: "var(--saffron)", opacity: 0.35 }} />
        <div style={{ width: "22%", background: "var(--text-tertiary)", opacity: 0.35 }} />
      </div>
    );
  }
  return (
    <div className="macro-bar" style={{ borderRadius: "100px" }}>
      <div style={{ width: `${(p / total) * 100}%`, background: "var(--botanical)" }} />
      <div style={{ width: `${(c / total) * 100}%`, background: "var(--saffron)" }} />
      <div style={{ width: `${(f / total) * 100}%`, background: "var(--text-tertiary)" }} />
    </div>
  );
}

export function FitSeal({ compliant, gi }) {
  if (compliant) {
    return <span className="fit-seal good">✓ Fits you</span>;
  }
  if (gi != null && Number(gi) >= 70) {
    return <span className="fit-seal warn">High GI</span>;
  }
  return <span className="fit-seal" style={{ color: "var(--saffron)" }}>Moderate</span>;
}
