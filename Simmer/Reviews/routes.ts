import ReviewsDao from "./dao";
import RecipesDao from "../Recipes/dao";
import { PUBLIC_USER_FIELDS, requireCurrentUser, resolveUserId, validId } from "../util";

export default function ReviewRoutes(app) {
  const dao = ReviewsDao();
  const recipesDao = RecipesDao();

  // Only rating and comment can be set by the client.
  const reviewFields = ({ rating, comment }) => ({ rating, comment });

  // Loads the review and checks the signed-in user wrote it.
  const findOwnReview = async (req, res) => {
    const currentUser = requireCurrentUser(req, res);
    if (!currentUser) return null;
    const { reviewId } = req.params;
    if (!validId(reviewId, res)) return null;
    const review = await dao.findReviewById(reviewId);
    if (!review) {
      res.sendStatus(404);
      return null;
    }
    if (String(review.author) !== String(currentUser._id)) {
      res.sendStatus(403);
      return null;
    }
    return review;
  };

  const findReviewsForRecipe = async (req, res) => {
    const { recipeId } = req.params;
    if (!validId(recipeId, res)) return;
    const reviews = await dao.findReviewsForRecipe(recipeId);
    res.json(reviews);
  };

  const findReviewsByAuthor = async (req, res) => {
    const userId = resolveUserId(req, res);
    if (!userId) return;
    const reviews = await dao.findReviewsByAuthor(userId);
    res.json(reviews);
  };

  const findLatestReviews = async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 10, 50);
    const reviews = await dao.findLatestReviews(limit);
    res.json(reviews);
  };

  const findTopRatedRecipes = async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 10, 50);
    const recipes = await dao.findTopRatedRecipes(limit);
    res.json(recipes);
  };

  const createReview = async (req, res) => {
    const currentUser = requireCurrentUser(req, res);
    if (!currentUser) return;
    const { recipeId } = req.params;
    if (!validId(recipeId, res)) return;
    const recipe = await recipesDao.findRecipeById(recipeId);
    if (!recipe) {
      res.sendStatus(404);
      return;
    }
    if (String(recipe.author?._id) === String(currentUser._id)) {
      res.status(403).json({ message: "You can't review your own recipe" });
      return;
    }
    const existing = await dao.findReviewByAuthorAndRecipe(currentUser._id, recipeId);
    if (existing) {
      res.status(400).json({ message: "You already reviewed this recipe" });
      return;
    }
    const newReview = await dao.createReview({
      ...reviewFields(req.body),
      author: currentUser._id,
      recipe: recipeId,
    });
    await newReview.populate("author", PUBLIC_USER_FIELDS);
    res.json(newReview);
  };

  const updateReview = async (req, res) => {
    const review = await findOwnReview(req, res);
    if (!review) return;
    await dao.updateReview(review._id, reviewFields(req.body));
    const updatedReview = await dao.findReviewById(review._id);
    await updatedReview.populate("author", PUBLIC_USER_FIELDS);
    res.json(updatedReview);
  };

  const deleteReview = async (req, res) => {
    const review = await findOwnReview(req, res);
    if (!review) return;
    const status = await dao.deleteReview(review._id);
    res.send(status);
  };

  app.get("/api/reviews/latest", findLatestReviews);
  app.get("/api/reviews/top-recipes", findTopRatedRecipes);
  app.put("/api/reviews/:reviewId", updateReview);
  app.delete("/api/reviews/:reviewId", deleteReview);
  app.get("/api/recipes/:recipeId/reviews", findReviewsForRecipe);
  app.post("/api/recipes/:recipeId/reviews", createReview);
  app.get("/api/users/:userId/reviews", findReviewsByAuthor);
}
