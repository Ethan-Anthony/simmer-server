import mongoose from "mongoose";

// One collection for both kinds of recipe:
// - CHEF recipes are written by a chef on Simmer (author is set)
// - MEALDB recipes are local records of TheMealDB recipes (mealId is set),
//   created the first time someone reviews or favorites them
const recipeSchema = new mongoose.Schema(
  {
    source: { type: String, enum: ["MEALDB", "CHEF"], required: true },
    mealId: { type: String, unique: true, sparse: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "UserModel" },
    name: { type: String, required: true, trim: true },
    thumbnail: String,
    category: String,
    area: String,
    ingredients: [String],
    instructions: String,
  },
  { collection: "recipes", timestamps: true }
);
export default recipeSchema;
