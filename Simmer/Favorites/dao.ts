import model from "./model";
import { PUBLIC_USER_FIELDS } from "../util";

export default function FavoritesDao() {
  async function findRecipesForUser(userId) {
    const favorites = await model
      .find({ user: userId })
      .populate({ path: "recipe", populate: { path: "author", select: "username firstName lastName" } })
      .sort({ createdAt: -1 });
    return favorites.map((favorite) => favorite.recipe).filter(Boolean);
  }
  async function findUsersForRecipe(recipeId) {
    const favorites = await model
      .find({ recipe: recipeId })
      .populate("user", PUBLIC_USER_FIELDS)
      .sort({ createdAt: -1 });
    return favorites.map((favorite) => favorite.user).filter(Boolean);
  }
  async function favoriteRecipe(userId, recipeId) {
    const existing = await model.findOne({ user: userId, recipe: recipeId });
    if (existing) return existing;
    return model.create({ user: userId, recipe: recipeId });
  }
  function unfavoriteRecipe(userId, recipeId) {
    return model.deleteOne({ user: userId, recipe: recipeId });
  }
  function deleteFavoritesForRecipe(recipeId) {
    return model.deleteMany({ recipe: recipeId });
  }
  return {
    findRecipesForUser, findUsersForRecipe, favoriteRecipe,
    unfavoriteRecipe, deleteFavoritesForRecipe,
  };
}
