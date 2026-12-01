import { containsPhrase, normalize } from "@/lib/ingredients";

/** The pantry's shelves, top to bottom. */
export const SHELVES = [
  { key: "produce", name: "produce", tint: "var(--sage)" },
  { key: "protein", name: "meat & fish", tint: "#f5d5c4" },
  { key: "dairy", name: "dairy & eggs", tint: "var(--butter)" },
  { key: "grains", name: "grains & bread", tint: "#e8d9c0" },
  { key: "seasonings", name: "seasonings & sauces", tint: "var(--pink)" },
  { key: "other", name: "other", tint: "var(--blue)" },
] as const;

export type ShelfKey = (typeof SHELVES)[number]["key"];

/** Where you put something yourself, when it isn't where we'd guess. item → shelf */
export type ShelfMap = Record<string, ShelfKey>;

const WORDS: Record<Exclude<ShelfKey, "other">, string[]> = {
  produce: [
    "apple", "banana", "lemon", "lime", "orange", "berry", "strawberry", "blueberry", "raspberry", "grape",
    "mango", "pineapple", "peach", "pear", "plum", "kiwi", "melon", "watermelon", "avocado", "tomato",
    "potato", "sweet potato", "onion", "green onion", "scallion", "shallot", "garlic", "ginger", "carrot",
    "celery", "cucumber", "lettuce", "spinach", "kale", "cabbage", "napa cabbage", "bok choy", "broccoli",
    "cauliflower", "bell pepper", "jalapeno", "zucchini", "eggplant", "mushroom", "corn", "pea", "bean sprout",
    "cilantro", "parsley", "basil", "mint", "dill", "herb", "radish", "daikon", "beet", "squash", "pumpkin",
    "asparagus", "green bean", "leek", "fruit", "vegetable", "veggie", "arugula", "edamame", "chive",
  ],
  protein: [
    "chicken", "chicken thigh", "chicken breast", "beef", "ground beef", "pork", "pork belly", "bacon", "ham",
    "sausage", "turkey", "lamb", "steak", "tuna", "salmon", "shrimp", "prawn", "fish", "cod", "tilapia", "crab",
    "spam", "tofu", "tempeh", "hot dog", "meatball", "anchovy", "sardine", "scallop", "squid", "duck",
    "deli meat", "pepperoni", "prosciutto", "chorizo", "fish cake",
  ],
  dairy: [
    "egg", "milk", "cheese", "cheddar", "mozzarella", "parmesan", "feta", "butter", "cream", "sour cream",
    "heavy cream", "yogurt", "greek yogurt", "cream cheese", "ricotta", "oat milk", "almond milk", "soy milk",
    "half and half", "whipped cream", "brie", "gouda",
  ],
  grains: [
    "rice", "bread", "rye bread", "pasta", "spaghetti", "noodle", "egg noodle", "ramen", "udon", "soba", "flour",
    "oat", "oatmeal", "cereal", "tortilla", "bagel", "bun", "pita", "naan", "couscous", "quinoa", "cracker",
    "panko", "breadcrumb", "rice cake", "tteok", "dumpling wrapper", "toast", "granola", "english muffin",
    "croissant", "baguette", "sourdough", "rice paper", "macaroni", "penne", "lasagna",
  ],
  seasonings: [
    "salt", "pepper", "black pepper", "soy sauce", "sauce", "ketchup", "mustard", "mayo", "mayonnaise",
    "sriracha", "gochujang", "gochugaru", "hot sauce", "vinegar", "rice vinegar", "sesame oil", "olive oil",
    "oil", "chili oil", "chili crisp", "chili flake", "honey", "sugar", "brown sugar", "maple syrup", "syrup",
    "miso", "fish sauce", "oyster sauce", "hoisin", "paprika", "cumin", "cinnamon", "oregano", "thyme",
    "rosemary", "curry", "curry powder", "garlic powder", "onion powder", "bouillon", "stock", "broth",
    "chicken stock", "chicken broth", "beef broth", "dashi", "mirin", "sake", "cooking wine", "spice",
    "seasoning", "salsa", "pesto", "jam", "peanut butter", "nutella", "dressing", "ranch", "bbq sauce",
    "teriyaki", "worcestershire", "vanilla", "baking soda", "baking powder", "yeast", "cornstarch", "msg",
    "furikake", "sesame seed", "tahini", "ponzu", "sambal", "harissa", "pepper flake",
  ],
};

const LOOKUP = Object.entries(WORDS).flatMap(([shelf, words]) =>
  words.map((w) => ({ shelf: shelf as ShelfKey, word: normalize(w) })),
);

/** Best guess for where something lives. The longest match wins, so "garlic powder" is a seasoning, not produce. */
export function guessShelf(item: string): ShelfKey {
  const name = normalize(item);
  let best: { shelf: ShelfKey; len: number } = { shelf: "other", len: 0 };
  for (const { shelf, word } of LOOKUP) {
    if (word.length > best.len && containsPhrase(name, word)) best = { shelf, len: word.length };
  }
  return best.shelf;
}

const KEYS = new Set<string>(SHELVES.map((s) => s.key));

export function shelfOf(item: string, map: ShelfMap): ShelfKey {
  const placed = map[item];
  return placed && KEYS.has(placed) ? placed : guessShelf(item);
}

/** Only keep the spots that differ from the guess, for items still in the pantry. */
export function tidyShelves(items: string[], map: ShelfMap): ShelfMap {
  const out: ShelfMap = {};
  for (const item of items) {
    const placed = map[item];
    if (placed && KEYS.has(placed) && placed !== guessShelf(item)) out[item] = placed;
  }
  return out;
}
