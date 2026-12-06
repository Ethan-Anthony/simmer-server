import FavoritesDao from "./dao";
import RecipesDao from "../Recipes/dao";
import { resolveOwnUserId, resolveUserId, validId } from "../util";

export default function FavoriteRoutes(app) {
  const dao = FavoritesDao();
  const recipesDao = RecipesDao();

  const findRecipesForUser = async (req, res) => {
    const userId = resolveUserId(req, res);
    if (!userId) return;
    const recipes = await dao.findRecipesForUser(userId);
    res.json(recipes);
  };

  const findUsersForRecipe = async (req, res) => {
    const { recipeId } = req.params;
    if (!validId(recipeId, res)) return;
    const users = await dao.findUsersForRecipe(recipeId);
    res.json(users);
  };

  const favoriteRecipe = async (req, res) => {
    const userId = resolveOwnUserId(req, res);
    if (!userId) return;
    const { recipeId } = req.params;
    if (!validId(recipeId, res)) return;
    const recipe = await recipesDao.findRecipeById(recipeId);
    if (!recipe) {
      res.sendStatus(404);
      return;
    }
    const favorite = await dao.favoriteRecipe(userId, recipeId);
    res.json(favorite);
  };

  const unfavoriteRecipe = async (req, res) => {
    const userId = resolveOwnUserId(req, res);
    if (!userId) return;
    const { recipeId } = req.params;
    if (!validId(recipeId, res)) return;
    const status = await dao.unfavoriteRecipe(userId, recipeId);
    res.send(status);
  };

  app.get("/api/users/:userId/favorites", findRecipesForUser);
  app.post("/api/users/:userId/favorites/:recipeId", favoriteRecipe);
  app.delete("/api/users/:userId/favorites/:recipeId", unfavoriteRecipe);
  app.get("/api/recipes/:recipeId/favorites", findUsersForRecipe);
}
