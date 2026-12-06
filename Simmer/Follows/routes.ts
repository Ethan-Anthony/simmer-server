import FollowsDao from "./dao";
import UsersDao from "../Users/dao";
import { resolveOwnUserId, resolveUserId, validId } from "../util";

export default function FollowRoutes(app) {
  const dao = FollowsDao();
  const usersDao = UsersDao();

  const findChefsFollowedBy = async (req, res) => {
    const userId = resolveUserId(req, res);
    if (!userId) return;
    const chefs = await dao.findChefsFollowedBy(userId);
    res.json(chefs);
  };

  const findFollowersOf = async (req, res) => {
    const userId = resolveUserId(req, res);
    if (!userId) return;
    const followers = await dao.findFollowersOf(userId);
    res.json(followers);
  };

  const followChef = async (req, res) => {
    const userId = resolveOwnUserId(req, res);
    if (!userId) return;
    const { chefId } = req.params;
    if (!validId(chefId, res)) return;
    if (chefId === userId) {
      res.status(400).json({ message: "You can't follow yourself" });
      return;
    }
    const chef = await usersDao.findUserById(chefId);
    if (!chef || chef.get("role") !== "CHEF") {
      res.status(404).json({ message: "Only chefs can be followed" });
      return;
    }
    const follow = await dao.followChef(userId, chefId);
    res.json(follow);
  };

  const unfollowChef = async (req, res) => {
    const userId = resolveOwnUserId(req, res);
    if (!userId) return;
    const { chefId } = req.params;
    if (!validId(chefId, res)) return;
    const status = await dao.unfollowChef(userId, chefId);
    res.send(status);
  };

  app.get("/api/users/:userId/following", findChefsFollowedBy);
  app.get("/api/users/:userId/followers", findFollowersOf);
  app.post("/api/users/:userId/following/:chefId", followChef);
  app.delete("/api/users/:userId/following/:chefId", unfollowChef);
}
