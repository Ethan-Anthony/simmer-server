import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "UserModel", required: true },
    recipe: { type: mongoose.Schema.Types.ObjectId, ref: "RecipeModel", required: true },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: "Rating must be a whole number" },
    },
    comment: { type: String, trim: true, maxlength: 2000 },
  },
  { collection: "reviews", timestamps: true }
);
// One review per user per recipe.
reviewSchema.index({ author: 1, recipe: 1 }, { unique: true });
export default reviewSchema;
