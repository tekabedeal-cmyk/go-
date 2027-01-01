/**
 * Go Foodie Café & Restaurant menu.
 * Exact items, source keys, and integer-cent ETB prices ported from the
 * Go Foodie monorepo (apps/customer/src/food/go-foodie-menu.ts).
 */

export type CategoryId =
  | "breakfast"
  | "traditional"
  | "salad-rice"
  | "burger"
  | "pizza"
  | "chicken"
  | "fish"
  | "pasta"
  | "wraps-clubs"
  | "steak"
  | "kids"
;

export interface MenuCategory {
  id: CategoryId;
  label: string;
  description: string;
  imageUrl?: string;
}

export interface MenuItem {
  /** Stable backend sourceKey matching businessMenuItem.sourceKey. */
  id: string;
  name: string;
  categoryId: CategoryId;
  categoryLabel: string;
  /** Integer cents ETB (matching backend Prisma schema). */
  priceCents: number;
  featured?: boolean;
  fasting?: boolean;
  imageUrl?: string;
}

const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, "")}`;

export const HERO_IMAGE = assetUrl("src/assets/images/hero_gofoodie_feast_1798813767441.jpg");

export const KITCHEN_INFO = {
  name: "Go Foodie Café & Restaurant",
  address: "Kaliti, Addis Ababa",
  /** Unified coordinate from backend/prisma/seed-phase-one.ts */
  lat: 8.8743124,
  lng: 38.8188597,
  etaRange: "25–40 min",
  hours: "Daily, 7:30 AM – 9:30 PM",
  phone: "+251 90 031 2199",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=8.8743124,38.8188597",
} as const;

export const PAYMENT_ACCOUNTS = [
  {
    id: "TELEBIRR" as const,
    title: "Telebirr",
    accountName: "Sara Tesfaye",
    accountNumber: "0900312199",
    hint: "Transfer the exact total via Telebirr mobile wallet.",
  },
  {
    id: "CBE" as const,
    title: "Commercial Bank of Ethiopia",
    accountName: "Sara Tesfaye",
    accountNumber: "1000733820148",
    hint: "Use CBE Mobile Banking or any branch deposit.",
  },
] as const;

export const MENU_CATEGORIES: MenuCategory[] = [
  { id: "breakfast", label: "Breakfast", description: "Morning fetira, chechebsa, ful, and eggs", imageUrl: assetUrl("src/assets/images/dish_breakfast_spread_1798813771276.jpg") },
  { id: "traditional", label: "Traditional", description: "Tibs, shiro, and sharing combos with injera", imageUrl: assetUrl("src/assets/images/dish_traditional_combo_1798813767462.jpg") },
  { id: "salad-rice", label: "Salad & Rice", description: "Crisp bowls and seasoned basmati plates", imageUrl: assetUrl("src/assets/images/menu_special_salad_1798839351548.jpg") },
  { id: "burger", label: "Burgers", description: "Stacked brioche burgers and toasted sandwiches", imageUrl: assetUrl("src/assets/images/dish_signature_burger_1798813768867.jpg") },
  { id: "pizza", label: "Pizza", description: "Stone-baked specialty pies made to order", imageUrl: assetUrl("src/assets/images/dish_artisan_pizza_1798813769097.jpg") },
  { id: "chicken", label: "Chicken", description: "Roasted, sizzling, and crispy chicken plates", imageUrl: assetUrl("src/assets/images/dish_chicken_platter_1798813770651.jpg") },
  { id: "fish", label: "Fish", description: "Fresh goulash, cutlets, and golden fingers", imageUrl: assetUrl("src/assets/images/hero_fish_goulash_white_1798839233232.jpg") },
  { id: "pasta", label: "Pasta", description: "Classic spaghetti and creamy alfredo plates", imageUrl: assetUrl("src/assets/images/menu_spaghetti_bolognese_1798839354485.jpg") },
  { id: "wraps-clubs", label: "Wraps & Clubs", description: "Toasted club sandwiches and savory wraps", imageUrl: assetUrl("src/assets/images/hero_special_shawarma_1798838706891.jpg") },
  { id: "steak", label: "Steak", description: "Grilled and herb-butter beef steaks", imageUrl: assetUrl("src/assets/images/hero_grill_butter_steak_1798838706098.jpg") },
  { id: "kids", label: "Kids Menu", description: "Mild, smaller portions for young diners", imageUrl: assetUrl("src/assets/images/menu_kids_mini_burger_1798839354139.jpg") },
];

export const MENU_ITEMS: MenuItem[] = [
  { id: "breakfast-pan-cake", name: "Pan Cake", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 30000, fasting: true },
  { id: "breakfast-french-toast", name: "French Toast", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 33000, fasting: true },
  { id: "breakfast-special-fetira", name: "Special Fetira", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 45000, featured: true, imageUrl: assetUrl("src/assets/images/dish_breakfast_spread_1798813771276.jpg") },
  { id: "breakfast-fasting-fetira", name: "Fasting Fetira", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 35000, fasting: true },
  { id: "breakfast-special-chechebsa", name: "Special Chechebsa", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 44000, featured: true, imageUrl: assetUrl("src/assets/images/special_chechebsa_1798838258663.jpg") },
  { id: "breakfast-fasting-chechebsa", name: "Fasting Chechebsa", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 30000, fasting: true },
  { id: "breakfast-special-ful", name: "Special Ful", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 40000, imageUrl: assetUrl("src/assets/images/menu_special_ful_1798839354087.jpg") },
  { id: "breakfast-normal-ful", name: "Normal Ful", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 30000 },
  { id: "breakfast-scrambled-egg", name: "Scrambled Egg", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 35000 },
  { id: "breakfast-special-omelette", name: "Special Omelette", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 50000 },
  { id: "breakfast-egg-sandwich", name: "Egg Sandwich", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 40000 },
  { id: "breakfast-kuanta-firfir", name: "Kuanta Firfir", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 50000 },
  { id: "breakfast-dulet", name: "Dulet", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 45000 },
  { id: "breakfast-fasting-firfir", name: "Fasting Firfir", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 30000, fasting: true },
  { id: "breakfast-spring-role", name: "Spring Role", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 48000 },
  { id: "breakfast-egg-with-meat", name: "Egg With Meat", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 49000 },
  { id: "breakfast-spring-role-with-vegetable", name: "Spring Role With Vegetable", categoryId: "breakfast", categoryLabel: "Breakfast", priceCents: 35000, fasting: true },
  { id: "traditional-dish-chekena-tibs", name: "Chekena Tibs", categoryId: "traditional", categoryLabel: "Traditional", priceCents: 60000, imageUrl: assetUrl("src/assets/images/dish_traditional_combo_1798813767462.jpg") },
  { id: "traditional-dish-shiro", name: "Shiro", categoryId: "traditional", categoryLabel: "Traditional", priceCents: 35000, fasting: true, imageUrl: assetUrl("src/assets/images/menu_traditional_shiro_1798839353430.jpg") },
  { id: "traditional-dish-tegabino", name: "Tegabino", categoryId: "traditional", categoryLabel: "Traditional", priceCents: 40000, fasting: true },
  { id: "traditional-dish-shiro-with-salad", name: "Shiro With Salad", categoryId: "traditional", categoryLabel: "Traditional", priceCents: 45000, fasting: true },
  { id: "traditional-dish-go-foodie-combo", name: "Go Foodie Combo", categoryId: "traditional", categoryLabel: "Traditional", priceCents: 200000, featured: true, imageUrl: assetUrl("src/assets/images/dish_traditional_combo_1798813767462.jpg") },
  { id: "traditional-dish-half-go-foodie-combo", name: "Half Go Foodie Combo", categoryId: "traditional", categoryLabel: "Traditional", priceCents: 110000 },
  { id: "traditional-dish-fasting-go-foodie-combo", name: "Fasting Go Foodie Combo", categoryId: "traditional", categoryLabel: "Traditional", priceCents: 120000, fasting: true },
  { id: "traditional-dish-half-fasting-combo", name: "Half Fasting Combo", categoryId: "traditional", categoryLabel: "Traditional", priceCents: 70000, fasting: true },
  { id: "traditional-dish-cooked-vegetable", name: "Cooked Vegetable", categoryId: "traditional", categoryLabel: "Traditional", priceCents: 38000, fasting: true },
  { id: "salad-rice-fruit-punch", name: "Fruit Punch", categoryId: "salad-rice", categoryLabel: "Salad & Rice", priceCents: 35000, fasting: true },
  { id: "salad-rice-mixed-salad", name: "Mixed Salad", categoryId: "salad-rice", categoryLabel: "Salad & Rice", priceCents: 50000, fasting: true },
  { id: "salad-rice-chicken-salad", name: "Chicken Salad", categoryId: "salad-rice", categoryLabel: "Salad & Rice", priceCents: 58000 },
  { id: "salad-rice-avocado-salad", name: "Avocado Salad", categoryId: "salad-rice", categoryLabel: "Salad & Rice", priceCents: 45000, fasting: true },
  { id: "salad-rice-tuna-salad", name: "Tuna Salad", categoryId: "salad-rice", categoryLabel: "Salad & Rice", priceCents: 65000 },
  { id: "salad-rice-special-go-foodie-salad", name: "Special Go Foodie Salad", categoryId: "salad-rice", categoryLabel: "Salad & Rice", priceCents: 67000, imageUrl: assetUrl("src/assets/images/menu_special_salad_1798839351548.jpg") },
  { id: "salad-rice-basmati-rice-with-bolognese-sauce", name: "Basmati Rice with Bolognese Sauce", categoryId: "salad-rice", categoryLabel: "Salad & Rice", priceCents: 50000 },
  { id: "salad-rice-basmati-rice-with-vegetable", name: "Basmati Rice with Vegetable", categoryId: "salad-rice", categoryLabel: "Salad & Rice", priceCents: 40000, fasting: true },
  { id: "salad-rice-basmati-rice-with-chicken", name: "Basmati Rice With Chicken", categoryId: "salad-rice", categoryLabel: "Salad & Rice", priceCents: 65000, imageUrl: assetUrl("src/assets/images/menu_basmati_rice_chicken_1798839353103.jpg") },
  { id: "burger-chicken-burger", name: "Chicken Burger", categoryId: "burger", categoryLabel: "Burgers", priceCents: 78000 },
  { id: "burger-double-chicken-burger", name: "Double Chicken Burger", categoryId: "burger", categoryLabel: "Burgers", priceCents: 95000, imageUrl: assetUrl("src/assets/images/dish_signature_burger_1798813768867.jpg") },
  { id: "burger-go-foodie-burger", name: "Go Foodie Burger", categoryId: "burger", categoryLabel: "Burgers", priceCents: 80000, featured: true, imageUrl: assetUrl("src/assets/images/dish_signature_burger_1798813768867.jpg") },
  { id: "burger-beef-burger", name: "Beef Burger", categoryId: "burger", categoryLabel: "Burgers", priceCents: 60000 },
  { id: "burger-cheese-burger", name: "Cheese Burger", categoryId: "burger", categoryLabel: "Burgers", priceCents: 65000 },
  { id: "burger-chicken-sandwich", name: "Chicken Sandwich", categoryId: "burger", categoryLabel: "Burgers", priceCents: 65000 },
  { id: "burger-beef-mortadella-cheese-sandwich", name: "Beef Mortadella & Cheese Sandwich", categoryId: "burger", categoryLabel: "Burgers", priceCents: 50000 },
  { id: "burger-egg-burger", name: "Egg Burger", categoryId: "burger", categoryLabel: "Burgers", priceCents: 60000 },
  { id: "burger-double-burger", name: "Double Burger", categoryId: "burger", categoryLabel: "Burgers", priceCents: 95000 },
  { id: "burger-burrito", name: "Burrito", categoryId: "burger", categoryLabel: "Burgers", priceCents: 90000 },
  { id: "pizza-chicken-pizza", name: "Chicken Pizza", categoryId: "pizza", categoryLabel: "Pizza", priceCents: 85000, imageUrl: assetUrl("src/assets/images/dish_artisan_pizza_1798813769097.jpg") },
  { id: "pizza-large-meat-lover-spicy-pizza", name: "Large Meat Lover Spicy Pizza", categoryId: "pizza", categoryLabel: "Pizza", priceCents: 75000 },
  { id: "pizza-large-margharitta-pizza", name: "Large Margharitta Pizza", categoryId: "pizza", categoryLabel: "Pizza", priceCents: 60000 },
  { id: "pizza-tuna-pizza", name: "Tuna Pizza", categoryId: "pizza", categoryLabel: "Pizza", priceCents: 78000 },
  { id: "pizza-fasting-tuna-pizza", name: "Fasting Tuna Pizza", categoryId: "pizza", categoryLabel: "Pizza", priceCents: 75000 },
  { id: "pizza-large-vegetable-pizza", name: "Large Vegetable Pizza", categoryId: "pizza", categoryLabel: "Pizza", priceCents: 60000, fasting: true },
  { id: "pizza-four-season-pizza", name: "Four Season Pizza", categoryId: "pizza", categoryLabel: "Pizza", priceCents: 90000 },
  { id: "pizza-go-foodie-special-pizza", name: "Go Foodie Special Pizza", categoryId: "pizza", categoryLabel: "Pizza", priceCents: 95000, featured: true, imageUrl: assetUrl("assets/aistudio/Gemini_Generated_Image_dbf85a278138a648_6b13b5b3.jpeg") },
  { id: "pizza-pepperoni-pizza", name: "Pepperoni Pizza", categoryId: "pizza", categoryLabel: "Pizza", priceCents: 80000 },
  { id: "pizza-crispy-chicken-pizza", name: "Crispy Chicken Pizza", categoryId: "pizza", categoryLabel: "Pizza", priceCents: 90000 },
  { id: "chicken-chicken-nuggets", name: "Chicken Nuggets", categoryId: "chicken", categoryLabel: "Chicken", priceCents: 85000 },
  { id: "chicken-chicken-sizzling", name: "Chicken Sizzling", categoryId: "chicken", categoryLabel: "Chicken", priceCents: 80000 },
  { id: "chicken-grilled-chicken-breast", name: "Grilled Chicken Breast", categoryId: "chicken", categoryLabel: "Chicken", priceCents: 83000 },
  { id: "chicken-whole-chicken-roast", name: "Whole Chicken Roast", categoryId: "chicken", categoryLabel: "Chicken", priceCents: 330000, featured: true, imageUrl: assetUrl("assets/aistudio/Gemini_Generated_Image_fcdc284864874b83_1164467e.jpeg") },
  { id: "chicken-half-chicken-roast", name: "Half Chicken Roast", categoryId: "chicken", categoryLabel: "Chicken", priceCents: 170000, imageUrl: assetUrl("src/assets/images/dish_chicken_platter_1798813770651.jpg") },
  { id: "chicken-stir-fried-chicken", name: "Stir Fried Chicken", categoryId: "chicken", categoryLabel: "Chicken", priceCents: 89000 },
  { id: "chicken-chicken-cutlet", name: "Chicken Cutlet", categoryId: "chicken", categoryLabel: "Chicken", priceCents: 96000 },
  { id: "chicken-crispy-chicken", name: "Crispy Chicken", categoryId: "chicken", categoryLabel: "Chicken", priceCents: 110000, imageUrl: assetUrl("src/assets/images/dish_chicken_platter_1798813770651.jpg") },
  { id: "chicken-chicken-tibs", name: "Chicken Tibs", categoryId: "chicken", categoryLabel: "Chicken", priceCents: 90000 },
  { id: "fish-fish-goulash", name: "Fish Goulash", categoryId: "fish", categoryLabel: "Fish", priceCents: 70000, imageUrl: assetUrl("src/assets/images/hero_fish_goulash_white_1798839233232.jpg") },
  { id: "fish-fish-cutlet", name: "Fish Cutlet", categoryId: "fish", categoryLabel: "Fish", priceCents: 65000 },
  { id: "fish-fish-finger", name: "Fish Finger", categoryId: "fish", categoryLabel: "Fish", priceCents: 70000 },
  { id: "speghett-tagliatelli-spaghetti-with-vegetable", name: "Spaghetti With Vegetable", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 46000, fasting: true },
  { id: "speghett-tagliatelli-spaghetti-with-tomato-sauce", name: "Spaghetti With Tomato Sauce", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 48000, fasting: true },
  { id: "speghett-tagliatelli-spaghetti-with-chicken-alfredo-pasta", name: "Spaghetti With Chicken Alfredo Pasta", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 80000 },
  { id: "speghett-tagliatelli-spaghetti-with-bolognese-sauce", name: "Spaghetti With Bolognese Sauce", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 60000, imageUrl: assetUrl("src/assets/images/menu_spaghetti_bolognese_1798839354485.jpg") },
  { id: "speghett-tagliatelli-spaghetti-with-tuna-sauce", name: "Spaghetti With Tuna Sauce", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 70000 },
  { id: "speghett-tagliatelli-spaghetti-with-chicken", name: "Spaghetti With Chicken", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 73000 },
  { id: "speghett-tagliatelli-grilled-chicken-alfredo", name: "Grilled Chicken Alfredo", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 93000 },
  { id: "speghett-tagliatelli-tagliatelle-with-bolognese-sauce", name: "Tagliatelle With Bolognese Sauce", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 57000 },
  { id: "speghett-tagliatelli-carbonara-sauce", name: "Carbonara Sauce", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 70000 },
  { id: "speghett-tagliatelli-classic-beef-lasagna", name: "Classic Beef Lasagna", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 100000 },
  { id: "speghett-tagliatelli-chicken-lasagna", name: "Chicken Lasagna", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 120000, imageUrl: assetUrl("src/assets/images/hero_chicken_lasagna_white_1798839233413.jpg") },
  { id: "speghett-tagliatelli-noodles", name: "Noodles", categoryId: "pasta", categoryLabel: "Pasta", priceCents: 80000 },
  { id: "wraps-clubs-chicken-wraps", name: "Chicken Wraps", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 73000, featured: true },
  { id: "wraps-clubs-tuna-club-sandwich", name: "Tuna Club Sandwich", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 70000 },
  { id: "wraps-clubs-beef-steak-sandwich", name: "Beef Steak Sandwich", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 60000 },
  { id: "wraps-clubs-vegetable-sandwich", name: "Vegetable Sandwich", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 37000, fasting: true },
  { id: "wraps-clubs-beef-kebab", name: "Beef Kebab", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 70000 },
  { id: "wraps-clubs-chicken-club-sandwich", name: "Chicken Club Sandwich", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 74000 },
  { id: "wraps-clubs-pepper-steak", name: "Pepper Steak", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 60000 },
  { id: "wraps-clubs-beef-wrap", name: "Beef Wrap", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 50000 },
  { id: "wraps-clubs-chicken-shawarma", name: "Chicken Shawarma", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 78000 },
  { id: "wraps-clubs-special-shawarma", name: "Special Shawarma", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 90000, imageUrl: assetUrl("src/assets/images/hero_special_shawarma_1798838706891.jpg") },
  { id: "wraps-clubs-tuna-wrap", name: "Tuna Wrap", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 70000 },
  { id: "wraps-clubs-fasting-tuna-sandwich", name: "Fasting Tuna Sandwich", categoryId: "wraps-clubs", categoryLabel: "Wraps & Clubs", priceCents: 60000 },
  { id: "steak-classic-grilled-steak", name: "Classic Grilled Steak", categoryId: "steak", categoryLabel: "Steak", priceCents: 80000 },
  { id: "steak-grill-butter-steak", name: "Grill Butter Steak", categoryId: "steak", categoryLabel: "Steak", priceCents: 85000, imageUrl: assetUrl("src/assets/images/hero_grill_butter_steak_1798838706098.jpg") },
  { id: "steak-beef-roasted-steak", name: "Beef Roasted Steak", categoryId: "steak", categoryLabel: "Steak", priceCents: 80000 },
  { id: "kids-menu-mini-beef-burger", name: "Mini Beef Burger", categoryId: "kids", categoryLabel: "Kids Menu", priceCents: 50000, imageUrl: assetUrl("src/assets/images/menu_kids_mini_burger_1798839354139.jpg") },
  { id: "kids-menu-chicken-nuggets", name: "Chicken Nuggets", categoryId: "kids", categoryLabel: "Kids Menu", priceCents: 85000 },
  { id: "kids-menu-hot-dogs", name: "Hot Dogs", categoryId: "kids", categoryLabel: "Kids Menu", priceCents: 40000 },
];

export interface HeroSlideMeta {
  itemId: string;
  tagline: string;
  alt: string;
}

/** Spotlights four signature dishes beyond the six Home Kitchen favorites grid. */
export const HERO_SLIDES: HeroSlideMeta[] = [
  {
    itemId: "steak-grill-butter-steak",
    tagline: "Flame-seared beef sliced hot with melted garlic herb butter and roasted tomatoes.",
    alt: "Sliced Grill Butter Steak sizzling in a cast-iron skillet with herb butter and rosemary",
  },
  {
    itemId: "speghett-tagliatelli-chicken-lasagna",
    tagline: "Slow-baked layers of shredded chicken, velvety béchamel, and golden mozzarella.",
    alt: "Bubbling baked Chicken Lasagna topped with melted cheese and fresh basil leaves",
  },
  {
    itemId: "wraps-clubs-special-shawarma",
    tagline: "Char-grilled spiced wraps loaded with fresh crunch, pickles, and creamy garlic sauce.",
    alt: "Special Shawarma wraps sliced open on a wooden board with crispy fries and garlic sauce",
  },
  {
    itemId: "fish-fish-goulash",
    tagline: "Tender seared fish simmered in rich tomato-herb sauce with peppers and charred lemon.",
    alt: "Sizzling Fish Goulash in a cast-iron skillet with bell peppers, herbs, and lemon",
  },
];

/**
 * Convert the live backend catalog into the storefront's presentation shape.
 * The server owns names, availability, source keys, and prices. The local
 * catalog is used only for visual metadata such as photos and featured cards.
 * Unknown categories are intentionally omitted so staff-only categories never
 * become visible in the customer app by accident.
 */
export function mapLiveMenuItems(
  rows: Array<{ sourceKey: string; category: string; name: string; price: number }>,
): MenuItem[] {
  const categoryIds: Record<string, CategoryId> = {
    breakfast: "breakfast",
    "traditional dish": "traditional",
    "salad&rice": "salad-rice",
    burger: "burger",
    pizza: "pizza",
    chicken: "chicken",
    fish: "fish",
    "speghett&tagliatelli": "pasta",
    "wraps/clubs": "wraps-clubs",
    steak: "steak",
    "kids menu": "kids",
  };
  const categoryLabels = new Map(MENU_CATEGORIES.map((category) => [category.id, category.label]));
  const visualMetadata = new Map(MENU_ITEMS.map((item) => [item.id, item]));

  return rows.flatMap((row) => {
    const categoryId = categoryIds[row.category.trim().toLowerCase()];
    if (!categoryId || !Number.isSafeInteger(row.price) || row.price < 0) return [];
    const metadata = visualMetadata.get(row.sourceKey);
    return [{
      id: row.sourceKey,
      name: row.name,
      categoryId,
      categoryLabel: categoryLabels.get(categoryId) ?? row.category,
      priceCents: row.price,
      ...(metadata?.featured ? { featured: true } : {}),
      ...(metadata?.fasting ? { fasting: true } : {}),
      ...(metadata?.imageUrl ? { imageUrl: metadata.imageUrl } : {}),
    }];
  });
}

export function formatEtb(cents: number): string {
  return `${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
}

export function formatEtbCompact(cents: number): string {
  const value = cents / 100;
  return `${Number.isInteger(value) ? value.toLocaleString("en-US") : value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
}
