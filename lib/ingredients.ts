/** Things everyone has, so they never count as "missing". */
export const ALWAYS_HAVE = ["salt", "pepper", "oil", "water"];

function singular(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.endsWith("oes")) return word.slice(0, -2);
  if (word.endsWith("ches") || word.endsWith("shes")) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

/** "Green Onions " → "green onion" */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9À-ɏ\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(singular)
    .join(" ");
}

/** True when every word of `needle` appears, in order, as whole words inside `hay`. */
export function containsPhrase(hay: string, needle: string): boolean {
  if (!needle) return false;
  return ` ${hay} `.includes(` ${needle} `);
}

/**
 * Does this ingredient match what was typed in the search box?
 * Whole words always match ("bread" → "rye bread"). A half-typed word matches only when it's
 * nearly finished ("tun" → "tuna"), so "egg" doesn't pull up "eggplant".
 */
export function matchesQuery(ingredient: string, query: string): boolean {
  const q = normalize(query);
  const ing = normalize(ingredient);
  if (!q) return false;
  if (containsPhrase(ing, q)) return true;
  const hay = ` ${ing}`;
  let at = hay.indexOf(` ${q}`);
  while (at !== -1) {
    const rest = hay.slice(at + 1 + q.length).split(" ")[0];
    if (q.length >= 3 && rest.length <= 3) return true;
    at = hay.indexOf(` ${q}`, at + 1);
  }
  return false;
}

/** Split the search box into separate ingredients: "tuna, rice" → ["tuna", "rice"] */
export function splitQuery(query: string): string[] {
  return query
    .split(/,|\+|&|\band\b/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Is an ingredient covered by something in the pantry? Works both ways: "bread" ↔ "rye bread". */
export function inPantry(ingredient: string, pantry: string[]): boolean {
  const ing = normalize(ingredient);
  if (!ing) return true;
  return [...pantry, ...ALWAYS_HAVE].some((item) => {
    const p = normalize(item);
    return containsPhrase(ing, p) || containsPhrase(p, ing);
  });
}

export function missingFrom(ingredients: string[], pantry: string[]): string[] {
  return ingredients.filter((i) => !inPantry(i, pantry));
}

/** Tidy one ingredient tag the person typed. */
export function cleanTag(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 40);
}

export function addTags(existing: string[], raw: string): string[] {
  const next = [...existing];
  for (const part of raw.split(/[,\n]/)) {
    const tag = cleanTag(part);
    if (tag && !next.some((t) => normalize(t) === normalize(tag))) next.push(tag);
  }
  return next;
}

// ── pulling ingredients out of a pasted recipe (best effort, always editable) ──

const UNITS = new Set([
  "cup", "cups", "c", "tbsp", "tbs", "tbsps", "tablespoon", "tablespoons", "tsp", "tsps", "teaspoon",
  "teaspoons", "g", "gram", "grams", "kg", "ml", "l", "liter", "liters", "litre", "litres", "oz", "ounce",
  "ounces", "lb", "lbs", "pound", "pounds", "can", "cans", "tin", "tins", "jar", "jars", "clove", "cloves",
  "slice", "slices", "pinch", "pinches", "handful", "handfuls", "bunch", "bunches", "piece", "pieces",
  "package", "packages", "pkg", "stick", "sticks", "dash", "dashes", "sprig", "sprigs", "sheet", "sheets",
  "bag", "bags", "box", "boxes", "block", "blocks", "cube", "cubes", "fillet", "fillets", "strip", "strips", "bottle", "bottles", "drizzle", "splash", "head", "heads", "stalk",
  "stalks", "scoop", "scoops", "x", "of", "a", "an",
]);

const DESCRIPTORS = new Set([
  "chopped", "diced", "minced", "sliced", "grated", "shredded", "fresh", "freshly", "large", "small",
  "medium", "big", "ground", "cooked", "uncooked", "drained", "rinsed", "softened", "melted", "optional",
  "finely", "roughly", "thinly", "about", "heaping", "packed", "room", "temperature", "to", "taste",
  "divided", "plus", "more", "for", "serving", "garnish", "leftover", "day-old", "cold", "warm", "hot",
  "some", "few", "bit",
]);

const STEP_WORDS = new Set([
  "mix", "add", "stir", "cook", "bake", "heat", "combine", "serve", "wrap", "shape", "place", "put",
  "pour", "whisk", "fry", "boil", "simmer", "preheat", "season", "top", "spread", "fold", "roll", "cut",
  "chop", "slice", "toast", "let", "bring", "remove", "transfer", "blend", "microwave", "repeat", "enjoy",
  "eat", "make", "set", "wet", "press", "layer", "drizzle", "sprinkle", "garnish", "flip", "grill",
]);

const FILLER_WORDS = new Set([
  "your", "the", "until", "into", "minute", "minutes", "min", "mins", "then", "with", "on", "in", "it",
  "them", "is", "are", "over", "around", "each", "per", "when", "while", "this", "that", "and", "or",
]);

const SECTION_START = /^\s*(ingredients?|you('|’)?ll need|what you need|shopping list)\b/i;
const SECTION_END = /^\s*(instructions?|directions?|method|steps?|how to|preparation|notes?)\b/i;

function cleanSegment(segment: string): string | null {
  let s = segment.toLowerCase();
  s = s.replace(/\(.*?\)/g, " "); // (about 2 cups)
  s = s.replace(/^[\s\-–—*•·▢□☐>]+/, ""); // bullets
  s = s.replace(/[½¼¾⅓⅔⅛]/g, " ");
  s = s.replace(/\d+([./-]\d+)?/g, " ");
  s = s.replace(/[^a-zÀ-ɏ\s'-]/g, " ");
  const words = s.split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  if (STEP_WORDS.has(words[0])) return null;
  if (words.some((w) => FILLER_WORDS.has(w))) return null;
  const kept = words.filter((w) => !UNITS.has(w) && !DESCRIPTORS.has(w));
  if (kept.length === 0 || kept.length > 3) return null;
  const tag = kept.join(" ");
  if (tag.length < 2 || tag.length > 30) return null;
  return tag;
}

/** Best guess at the ingredient list inside a pasted recipe. */
export function pullIngredients(recipe: string): string[] {
  const lines = recipe.split(/\r?\n/);
  const hasSection = lines.some((l) => SECTION_START.test(l));
  let inSection = !hasSection;
  const found: string[] = [];

  for (const line of lines) {
    if (SECTION_START.test(line)) {
      inSection = true;
      continue;
    }
    if (SECTION_END.test(line)) {
      if (hasSection) inSection = false;
      continue;
    }
    if (!inSection) continue;
    const words = line.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    // A long sentence with no commas is almost always a step, not an ingredient line.
    if (!hasSection && words.length > 8 && !line.includes(",")) continue;
    for (const segment of line.split(/,|;|\+|&|\band\b|\bor\b/)) {
      const tag = cleanSegment(segment);
      if (tag && !found.some((f) => normalize(f) === normalize(tag))) found.push(tag);
    }
  }
  return found.slice(0, 20);
}
