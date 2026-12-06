import model from "./model";

const AUTHOR_FIELDS = "username firstName lastName";
const MEALDB_LOOKUP = "https://www.themealdb.com/api/json/v1/1/lookup.php?i=";

export default function RecipesDao() {
  function findChefRecipes() {
    return model
      .find({ source: "CHEF" })
      .populate("author", AUTHOR_FIELDS)
      .sort({ createdAt: -1 });
  }
  function findChefRecipesByPartialName(partialName) {
    const regex = new RegExp(partialName, "i");
    return model
      .find({ source: "CHEF", name: { $regex: regex } })
      .populate("author", AUTHOR_FIELDS)
      .sort({ createdAt: -1 });
  }
  function findRecipesByAuthor(authorId) {
    return model
      .find({ author: authorId })
      .populate("author", AUTHOR_FIELDS)
      .sort({ createdAt: -1 });
  }
  function findRecipesByAuthors(authorIds, limit) {
    return model
      .find({ author: { $in: authorIds } })
      .populate("author", AUTHOR_FIELDS)
      .sort({ createdAt: -1 })
      .limit(limit);
  }
  function findRecipeById(recipeId) {
    return model.findById(recipeId).populate("author", AUTHOR_FIELDS);
  }
  function findRecipeByMealId(mealId) {
    return model.findOne({ mealId });
  }
  function createRecipe(recipe) {
    return model.create(recipe);
  }
  function updateRecipe(recipeId, recipeUpdates) {
    return model.updateOne(
      { _id: recipeId },
      { $set: recipeUpdates },
      { runValidators: true }
    );
  }
  function deleteRecipe(recipeId) {
    return model.deleteOne({ _id: recipeId });
  }

  // Returns the local record for a TheMealDB recipe, creating it the first time.
  // The details come from TheMealDB itself, not the request, so they can't be faked.
  async function findOrCreateMealDbRecipe(mealId) {
    const existing = await findRecipeByMealId(mealId);
    if (existing) return existing;
    const response = await fetch(`${MEALDB_LOOKUP}${encodeURIComponent(mealId)}`);
    const data = await response.json();
    const meal = data.meals?.[0];
    if (!meal) return null;
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
      const ingredient = meal[`strIngredient${i}`]?.trim();
      const measure = meal[`strMeasure${i}`]?.trim();
      if (ingredient) ingredients.push(measure ? `${measure} ${ingredient}` : ingredient);
    }
    return model.create({
      source: "MEALDB",
      mealId: meal.idMeal,
      name: meal.strMeal,
      thumbnail: meal.strMealThumb,
      category: meal.strCategory,
      area: meal.strArea,
      ingredients,
      instructions: meal.strInstructions,
    });
  }

  return {
    findChefRecipes, findChefRecipesByPartialName, findRecipesByAuthor,
    findRecipesByAuthors, findRecipeById, findRecipeByMealId, createRecipe, updateRecipe,
    deleteRecipe, findOrCreateMealDbRecipe,
  };
}
