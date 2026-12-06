import mongoose from "mongoose";

// Join collection: which users saved which recipes (many-to-many).
const favoriteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "UserModel", required: true },
    recipe: { type: mongoose.Schema.Types.ObjectId, ref: "RecipeModel", required: true },
  },
  { collection: "favorites", timestamps: true }
);
favoriteSchema.index({ user: 1, recipe: 1 }, { unique: true });
export default favoriteSchema;
