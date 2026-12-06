import model from "./model";
import { PUBLIC_USER_FIELDS } from "../util";

export default function FollowsDao() {
  async function findChefsFollowedBy(userId) {
    const follows = await model
      .find({ follower: userId })
      .populate("chef", PUBLIC_USER_FIELDS)
      .sort({ createdAt: -1 });
    return follows.map((follow) => follow.chef).filter(Boolean);
  }
  async function findFollowersOf(chefId) {
    const follows = await model
      .find({ chef: chefId })
      .populate("follower", PUBLIC_USER_FIELDS)
      .sort({ createdAt: -1 });
    return follows.map((follow) => follow.follower).filter(Boolean);
  }
  async function findChefIdsFollowedBy(userId) {
    const follows = await model.find({ follower: userId });
    return follows.map((follow) => follow.chef);
  }
  async function followChef(userId, chefId) {
    const existing = await model.findOne({ follower: userId, chef: chefId });
    if (existing) return existing;
    return model.create({ follower: userId, chef: chefId });
  }
  function unfollowChef(userId, chefId) {
    return model.deleteOne({ follower: userId, chef: chefId });
  }
  return {
    findChefsFollowedBy, findFollowersOf, findChefIdsFollowedBy,
    followChef, unfollowChef,
  };
}
