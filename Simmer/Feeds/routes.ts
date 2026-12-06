import FollowsDao from "../Follows/dao";
import RecipesDao from "../Recipes/dao";
import ReviewsDao from "../Reviews/dao";
import { resolveOwnUserId } from "../util";

// The signed-in home page: what the chefs you follow have been up to.
// (Anonymous home uses GET /api/reviews/latest, GET /api/recipes and GET /api/users?role=CHEF.)
export default function FeedRoutes(app) {
  const followsDao = FollowsDao();
  const recipesDao = RecipesDao();
  const reviewsDao = ReviewsDao();

  const findFeed = async (req, res) => {
    const userId = resolveOwnUserId(req, res);
    if (!userId) return;
    const limit = Math.min(Number(req.query.limit) || 10, 50);
    const chefIds = await followsDao.findChefIdsFollowedBy(userId);
    const [recipes, reviews] = await Promise.all([
      recipesDao.findRecipesByAuthors(chefIds, limit),
      reviewsDao.findReviewsByAuthors(chefIds, limit),
    ]);
    res.json({ recipes, reviews });
  };

  app.get("/api/users/:userId/feed", findFeed);
}
