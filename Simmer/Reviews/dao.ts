import model from "./model";
import { PUBLIC_USER_FIELDS } from "../util";

const RECIPE_FIELDS = "name thumbnail source mealId";

export default function ReviewsDao() {
  function findReviewsForRecipe(recipeId) {
    return model
      .find({ recipe: recipeId })
      .populate("author", PUBLIC_USER_FIELDS)
      .sort({ createdAt: -1 });
  }
  function findReviewsByAuthor(authorId) {
    return model
      .find({ author: authorId })
      .populate("recipe", RECIPE_FIELDS)
      .sort({ createdAt: -1 });
  }
  function findReviewsByAuthors(authorIds, limit) {
    return model
      .find({ author: { $in: authorIds } })
      .populate("author", PUBLIC_USER_FIELDS)
      .populate("recipe", RECIPE_FIELDS)
      .sort({ createdAt: -1 })
      .limit(limit);
  }
  function findLatestReviews(limit) {
    return model
      .find()
      .populate("author", PUBLIC_USER_FIELDS)
      .populate("recipe", RECIPE_FIELDS)
      .sort({ createdAt: -1 })
      .limit(limit);
  }
  // Recipes with the best average rating, each with its averageRating, reviewCount and author.
  async function findTopRatedRecipes(limit) {
    const top = await model.aggregate([
      { $group: { _id: "$recipe", averageRating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } },
      { $sort: { averageRating: -1, reviewCount: -1 } },
      { $limit: limit },
      { $lookup: { from: "recipes", localField: "_id", foreignField: "_id", as: "recipe" } },
      { $unwind: "$recipe" },
      {
        $lookup: {
          from: "users",
          localField: "recipe.author",
          foreignField: "_id",
          as: "author",
          pipeline: [{ $project: { username: 1, firstName: 1, lastName: 1 } }],
        },
      },
    ]);
    return top.map(({ recipe, author, averageRating, reviewCount }) => ({
      ...recipe,
      author: author[0],
      averageRating,
      reviewCount,
    }));
  }
  function findReviewById(reviewId) {
    return model.findById(reviewId);
  }
  function findReviewByAuthorAndRecipe(authorId, recipeId) {
    return model.findOne({ author: authorId, recipe: recipeId });
  }
  function createReview(review) {
    return model.create(review);
  }
  function updateReview(reviewId, reviewUpdates) {
    return model.updateOne(
      { _id: reviewId },
      { $set: reviewUpdates },
      { runValidators: true }
    );
  }
  function deleteReview(reviewId) {
    return model.deleteOne({ _id: reviewId });
  }
  function deleteReviewsForRecipe(recipeId) {
    return model.deleteMany({ recipe: recipeId });
  }
  return {
    findReviewsForRecipe, findReviewsByAuthor, findReviewsByAuthors,
    findLatestReviews, findTopRatedRecipes, findReviewById, findReviewByAuthorAndRecipe,
    createReview, updateReview, deleteReview, deleteReviewsForRecipe,
  };
}
