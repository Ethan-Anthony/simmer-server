import mongoose from "mongoose";

// Base fields every account has. "role" is the discriminator key:
// every user is saved as either a COOK or a CHEF, never a plain user.
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, select: false },
    email: String,
    phone: String,
    firstName: String,
    lastName: String,
  },
  { collection: "users", discriminatorKey: "role", timestamps: true }
);

export const cookSchema = new mongoose.Schema({
  skillLevel: {
    type: String,
    enum: ["BEGINNER", "INTERMEDIATE", "ADVANCED"],
    default: "BEGINNER",
  },
  favoriteCuisine: String,
});

export const chefSchema = new mongoose.Schema({
  bio: String,
  specialty: String,
  website: String,
});

export default userSchema;
