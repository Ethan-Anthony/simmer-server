import mongoose from "mongoose";
import RecipesDao from "./dao";
import ReviewsDao from "../Reviews/dao";
import FavoritesDao from "../Favorites/dao";
import { isWebUrl } from "../util";

export default function RecipeRoutes(app) {
  const dao = RecipesDao();
  const reviewsDao = ReviewsDao();
  const favoritesDao = FavoritesDao();

  // Fields a client may never set directly.
  const stripProtectedFields = (body) => {
    const { _id, source, mealId, author, createdAt, updatedAt, ...rest } = body;
    return rest;
  };

  // Loads the recipe and checks the signed-in user wrote it.
  // Sends the error response itself and returns null if not.
  // A recipe photo has to be a web link (an uploaded photo's address is one too).
  const badThumbnail = (body, res) => {
    if (body.thumbnail && !isWebUrl(body.thumbnail)) {
      res.status(400).json({ message: "Photo URL must start with http:// or https://" });
      return true;
    }
    return false;
  };

  const findOwnRecipe = async (req, res) => {
    const { recipeId } = req.params;
    const currentUser = req.session["currentUser"];
    if (!currentUser) {
      res.sendStatus(401);
      return null;
    }
    if (!mongoose.isValidObjectId(recipeId)) {
      res.sendStatus(404);
      return null;
    }
    const recipe = await dao.findRecipeById(recipeId);
    if (!recipe) {
      res.sendStatus(404);
      return null;
    }
    if (String(recipe.author?._id) !== String(currentUser._id)) {
      res.sendStatus(403);
      return null;
    }
    return recipe;
  };

  const findChefRecipes = async (req, res) => {
    const { name } = req.query;
    const recipes = name
      ? await dao.findChefRecipesByPartialName(name)
      : await dao.findChefRecipes();
    res.json(recipes);
  };

  const findRecipeById = async (req, res) => {
    const { recipeId } = req.params;
    if (!mongoose.isValidObjectId(recipeId)) {
      res.sendStatus(404);
      return;
    }
    const recipe = await dao.findRecipeById(recipeId);
    if (!recipe) {
      res.sendStatus(404);
      return;
    }
    res.json(recipe);
  };

  const findRecipesByAuthor = async (req, res) => {
    let { userId } = req.params;
    if (userId === "current") {
      const currentUser = req.session["currentUser"];
      if (!currentUser) {
        res.sendStatus(401);
        return;
      }
      userId = currentUser._id;
    }
    if (!mongoose.isValidObjectId(userId)) {
      res.sendStatus(404);
      return;
    }
    const recipes = await dao.findRecipesByAuthor(userId);
    res.json(recipes);
  };

  const createRecipe = async (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!currentUser) {
      res.sendStatus(401);
      return;
    }
    if (currentUser.role !== "CHEF") {
      res.status(403).json({ message: "Only chefs can create recipes" });
      return;
    }
    if (badThumbnail(req.body, res)) return;
    const newRecipe = await dao.createRecipe({
      ...stripProtectedFields(req.body),
      source: "CHEF",
      author: currentUser._id,
    });
    res.json(newRecipe);
  };

  const updateRecipe = async (req, res) => {
    const recipe = await findOwnRecipe(req, res);
    if (!recipe) return;
    if (badThumbnail(req.body, res)) return;
    await dao.updateRecipe(recipe._id, stripProtectedFields(req.body));
    const updatedRecipe = await dao.findRecipeById(recipe._id);
    res.json(updatedRecipe);
  };

  const deleteRecipe = async (req, res) => {
    const recipe = await findOwnRecipe(req, res);
    if (!recipe) return;
    await reviewsDao.deleteReviewsForRecipe(recipe._id);
    await favoritesDao.deleteFavoritesForRecipe(recipe._id);
    const status = await dao.deleteRecipe(recipe._id);
    res.send(status);
  };

  // Local record for a TheMealDB recipe, or null if nobody has interacted with it yet.
  const findMealDbRecipe = async (req, res) => {
    const recipe = await dao.findRecipeByMealId(req.params.mealId);
    res.json(recipe);
  };

  // Creates the local record for a TheMealDB recipe if it doesn't exist yet.
  // Called right before someone reviews or favorites it, so it requires sign-in.
  const findOrCreateMealDbRecipe = async (req, res) => {
    if (!req.session["currentUser"]) {
      res.sendStatus(401);
      return;
    }
    const recipe = await dao.findOrCreateMealDbRecipe(req.params.mealId);
    if (!recipe) {
      res.status(404).json({ message: "No TheMealDB recipe with that id" });
      return;
    }
    res.json(recipe);
  };

  app.get("/api/recipes", findChefRecipes);
  app.get("/api/recipes/mealdb/:mealId", findMealDbRecipe);
  app.post("/api/recipes/mealdb/:mealId", findOrCreateMealDbRecipe);
  app.get("/api/recipes/:recipeId", findRecipeById);
  app.put("/api/recipes/:recipeId", updateRecipe);
  app.delete("/api/recipes/:recipeId", deleteRecipe);
  app.get("/api/users/:userId/recipes", findRecipesByAuthor);
  app.post("/api/users/current/recipes", createRecipe);
}
