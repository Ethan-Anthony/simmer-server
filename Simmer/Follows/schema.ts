import mongoose from "mongoose";

// Join collection: which users follow which chefs (many-to-many).
const followSchema = new mongoose.Schema(
  {
    follower: { type: mongoose.Schema.Types.ObjectId, ref: "UserModel", required: true },
    chef: { type: mongoose.Schema.Types.ObjectId, ref: "UserModel", required: true },
  },
  { collection: "follows", timestamps: true }
);
followSchema.index({ follower: 1, chef: 1 }, { unique: true });
export default followSchema;
