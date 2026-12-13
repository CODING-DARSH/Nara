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
  pizza:         "🍕",
  chinese:       "🥡",
  tibetan:       "🥟",
  cafe:          "☕",
  bakery:        "🥐",
  ice_cream:     "🍨",
  continental:   "🥗",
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
  pizza:         "linear-gradient(135deg, #fee2e2 0%, #fed7aa 100%)",
  chinese:       "linear-gradient(135deg, #ffedd5 0%, #fecaca 100%)",
  tibetan:       "linear-gradient(135deg, #fef3c7 0%, #e7e5e4 100%)",
  cafe:          "linear-gradient(135deg, #f5f5f4 0%, #d6d3d1 100%)",
  bakery:        "linear-gradient(135deg, #fef3c7 0%, #fed7aa 100%)",
  ice_cream:     "linear-gradient(135deg, #fce7f3 0%, #ddd6fe 100%)",
  continental:   "linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)",
};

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
  pizza:         "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80&auto=format&fit=crop",
  chinese:       "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&q=80&auto=format&fit=crop",
  tibetan:       "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=600&q=80&auto=format&fit=crop",
  cafe:          "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80&auto=format&fit=crop",
  bakery:        "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80&auto=format&fit=crop",
  ice_cream:     "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600&q=80&auto=format&fit=crop",
  continental:   "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80&auto=format&fit=crop",
};

// Dish-specific keyword -> photo mapping so distinct dishes get distinct photos
const DISH_KEYWORD_IMAGES = [
  ["idli",         "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&q=80&auto=format&fit=crop"],
  ["dosa",         "https://images.unsplash.com/photo-1630383249896-424e482df921?w=500&q=80&auto=format&fit=crop"],
  ["uttapam",      "https://images.unsplash.com/photo-1630383249896-424e482df921?w=500&q=80&auto=format&fit=crop"],
  ["biryani",      "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&q=80&auto=format&fit=crop"],
  ["pulao",        "https://images.unsplash.com/photo-1596797038530-2c107229654b?w=500&q=80&auto=format&fit=crop"],
  ["rice",         "https://images.unsplash.com/photo-1516684732162-798a0062be99?w=500&q=80&auto=format&fit=crop"],
  ["momo",         "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500&q=80&auto=format&fit=crop"],
  ["thukpa",       "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&q=80&auto=format&fit=crop"],
  ["noodle",       "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=500&q=80&auto=format&fit=crop"],
  ["pizza",        "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80&auto=format&fit=crop"],
  ["pasta",        "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=500&q=80&auto=format&fit=crop"],
  ["garlic bread", "https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?w=500&q=80&auto=format&fit=crop"],
  ["samosa",       "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&q=80&auto=format&fit=crop"],
  ["puri",         "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=500&q=80&auto=format&fit=crop"],
  ["pav bhaji",    "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=500&q=80&auto=format&fit=crop"],
  ["tandoori",     "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=500&q=80&auto=format&fit=crop"],
  ["tikka",        "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=500&q=80&auto=format&fit=crop"],
  ["butter chicken","https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=500&q=80&auto=format&fit=crop"],
  ["paneer",       "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&q=80&auto=format&fit=crop"],
  ["dal",          "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80&auto=format&fit=crop"],
  ["naan",         "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=500&q=80&auto=format&fit=crop"],
  ["paratha",      "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=500&q=80&auto=format&fit=crop"],
  ["roti",         "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=500&q=80&auto=format&fit=crop"],
  ["coffee",       "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80&auto=format&fit=crop"],
  ["cappuccino",   "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80&auto=format&fit=crop"],
  ["chai",         "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&q=80&auto=format&fit=crop"],
  ["lassi",        "https://images.unsplash.com/photo-1553787499-6f9133860278?w=500&q=80&auto=format&fit=crop"],
  ["ice cream",    "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500&q=80&auto=format&fit=crop"],
  ["kulfi",        "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500&q=80&auto=format&fit=crop"],
  ["gelato",       "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500&q=80&auto=format&fit=crop"],
  ["gulab jamun",  "https://images.unsplash.com/photo-1589119908995-c6837fa14848?w=500&q=80&auto=format&fit=crop"],
  ["croissant",    "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&q=80&auto=format&fit=crop"],
  ["brownie",      "https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=500&q=80&auto=format&fit=crop"],
  ["salad",        "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&q=80&auto=format&fit=crop"],
  ["bowl",         "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&q=80&auto=format&fit=crop"],
  ["fish",         "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500&q=80&auto=format&fit=crop"],
  ["soup",         "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=500&q=80&auto=format&fit=crop"],
];

export function cuisineEmoji(cuisine) {
  return CUISINE_EMOJI[cuisine] || "🍽";
}

export function cuisineGradient(cuisine) {
  return CUISINE_GRADIENT[cuisine] || "linear-gradient(135deg, #f3efe8 0%, #e6e0d5 100%)";
}

export function cuisineImage(cuisine) {
  return CUISINE_IMAGES[cuisine] || CUISINE_IMAGES.north_indian;
}

export function dishImage(dishName, cuisine) {
  const lower = (dishName || "").toLowerCase();
  for (const [kw, url] of DISH_KEYWORD_IMAGES) {
    if (lower.includes(kw)) return url;
  }
  return cuisineImage(cuisine);
}

export function formatDishName(name) {
  return (name || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
