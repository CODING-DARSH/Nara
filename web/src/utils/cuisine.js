export const CUISINE_EMOJI = {
  south_indian:  "🥘",
  north_indian:  "🍛",
  biryani:       "🍚",
  street_food:   "🌮",
  gujarati:      "🫓",
  maharashtrian: "🥙",
  bengali:       "🐟",
  rajasthani:    "🫕",
  dessert:       "🍮",
  beverage:      "☕",
  staple:        "🍽",
  goan:          "🍤",
};

const CUISINE_GRADIENT = {
  south_indian:  "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)",
  north_indian:  "linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)",
  biryani:       "linear-gradient(135deg, #fef9c3 0%, #fed7aa 100%)",
  street_food:   "linear-gradient(135deg, #ffedd5 0%, #fdba74 100%)",
  gujarati:      "linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)",
  maharashtrian: "linear-gradient(135deg, #fef3c7 0%, #fcd34d 100%)",
  bengali:       "linear-gradient(135deg, #cffafe 0%, #a5f3fc 100%)",
  rajasthani:    "linear-gradient(135deg, #ffe4e6 0%, #fecdd3 100%)",
  dessert:       "linear-gradient(135deg, #fae8ff 0%, #f5d0fe 100%)",
  beverage:      "linear-gradient(135deg, #f5f5f4 0%, #e7e5e4 100%)",
  staple:        "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)",
  goan:          "linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)",
};

// Curated food photography per cuisine (used until per-dish image_url is populated)
const CUISINE_IMAGES = {
  south_indian:  "https://images.unsplash.com/photo-1630383249896-424e482df921?w=600&q=80&auto=format&fit=crop",
  north_indian:  "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80&auto=format&fit=crop",
  biryani:       "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80&auto=format&fit=crop",
  street_food:   "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&q=80&auto=format&fit=crop",
  gujarati:      "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&q=80&auto=format&fit=crop",
  maharashtrian: "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=600&q=80&auto=format&fit=crop",
  bengali:       "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&q=80&auto=format&fit=crop",
  rajasthani:    "https://images.unsplash.com/photo-1596797038530-2c107229654b?w=600&q=80&auto=format&fit=crop",
  dessert:       "https://images.unsplash.com/photo-1589119908995-c6837fa14848?w=600&q=80&auto=format&fit=crop",
  beverage:      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600&q=80&auto=format&fit=crop",
  staple:        "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80&auto=format&fit=crop",
  goan:          "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&q=80&auto=format&fit=crop",
};

export function cuisineEmoji(cuisine) {
  return CUISINE_EMOJI[cuisine] || "🍽";
}

export function cuisineGradient(cuisine) {
  return CUISINE_GRADIENT[cuisine] || "linear-gradient(135deg, #f3efe8 0%, #e6e0d5 100%)";
}

export function cuisineImage(cuisine) {
  return CUISINE_IMAGES[cuisine] || CUISINE_IMAGES.north_indian;
}

export function formatDishName(name) {
  return (name || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
