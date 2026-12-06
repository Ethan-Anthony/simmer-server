import RecipeModel from "../Recipes/model";

const MEALDB_API = "https://www.themealdb.com/api/json/v1/1";
const ONE_DAY = 24 * 60 * 60 * 1000;
const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");

// TheMealDB's cuisine list has ~190 names but most have no recipes, and some recipes use
// names that aren't on the list ("India", "France"). So we count from the recipes themselves.
// That takes 26 requests (one per first letter), so the counts are kept in memory for a day.
let mealDbCounts: Promise<Record<string, number>> | null = null;
let loadedAt = 0;

async function fetchMealDbCounts() {
  const fetchJson = (url) =>
    fetch(url).then((response) => {
      if (!response.ok) throw new Error(`TheMealDB returned ${response.status}`);
      return response.json();
    });
  const [list, ...byLetter] = await Promise.all([
    fetchJson(`${MEALDB_API}/list.php?a=list`),
    ...LETTERS.map((letter) => fetchJson(`${MEALDB_API}/search.php?f=${letter}`)),
  ]);
  const counts: Record<string, number> = {};
  for (const { strArea } of list.meals ?? []) counts[strArea] = 0;
  for (const data of byLetter) {
    for (const meal of data.meals ?? []) {
      if (meal.strArea) counts[meal.strArea] = (counts[meal.strArea] ?? 0) + 1;
    }
  }
  delete counts["Unknown"];
  return counts;
}

export default function CuisinesDao() {
  function findMealDbCounts() {
    if (!mealDbCounts || Date.now() - loadedAt > ONE_DAY) {
      loadedAt = Date.now();
      mealDbCounts = fetchMealDbCounts().catch((error) => {
        mealDbCounts = null; // don't keep a failure; try again next request
        throw error;
      });
    }
    return mealDbCounts;
  }
  function findChefCounts() {
    return RecipeModel.aggregate([
      { $match: { source: "CHEF", area: { $nin: [null, ""] } } },
      { $group: { _id: "$area", count: { $sum: 1 } } },
    ]);
  }
  // Every cuisine with how many recipes it has (TheMealDB + Simmer chefs), A to Z.
  async function findCuisines() {
    const [mealDb, chef] = await Promise.all([findMealDbCounts(), findChefCounts()]);
    const cuisines = new Map<string, { name: string; recipeCount: number }>();
    for (const [name, count] of Object.entries(mealDb)) {
      cuisines.set(name.toLowerCase(), { name, recipeCount: count });
    }
    // Chefs type the cuisine themselves, so match names ignoring case.
    for (const { _id: name, count } of chef) {
      const key = name.trim().toLowerCase();
      const existing = cuisines.get(key);
      if (existing) existing.recipeCount += count;
      else cuisines.set(key, { name: name.trim(), recipeCount: count });
    }
    return [...cuisines.values()].sort((a, b) => a.name.localeCompare(b.name));
  }
  return { findCuisines };
}
