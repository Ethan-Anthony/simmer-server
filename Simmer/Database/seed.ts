// Fills the database with demo chefs, cooks, recipes, reviews, favorites and follows.
//   npm run seed                      -> the database in .env (or local Mongo)
//   DATABASE_CONNECTION_STRING=... npm run seed  -> another database, e.g. Atlas
// Safe to run more than once: anything that already exists is left alone,
// including existing accounts and their passwords.
import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import UserModel, { ChefModel, CookModel } from "../Users/model";
import RecipeModel from "../Recipes/model";
import ReviewModel from "../Reviews/model";
import FavoriteModel from "../Favorites/model";
import FollowModel from "../Follows/model";
import { chefs, cooks, reviews, favorites, follows } from "./data";

const CONNECTION_STRING =
  process.env.DATABASE_CONNECTION_STRING || "mongodb://127.0.0.1:27017/simmer";
// Every new demo account gets this password.
const PASSWORD = process.env.SEED_PASSWORD || "simmer123";

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY);

// Save with our own createdAt so the demo history is spread over a few weeks.
const saveAt = (model: mongoose.Model<any>, fields: object, createdAt: Date) =>
  new model({ ...fields, createdAt, updatedAt: createdAt }).save({ timestamps: false });

await mongoose.connect(CONNECTION_STRING);
console.log(`Seeding ${mongoose.connection.host}/${mongoose.connection.name}`);
const password = await bcrypt.hash(PASSWORD, 10);
const created = { users: 0, recipes: 0, reviews: 0, favorites: 0, follows: 0 };

// Users, keyed by username
const users: Record<string, any> = {};
const accounts = [
  ...chefs.map(({ recipes, ...chef }) => ({ model: ChefModel, fields: chef })),
  ...cooks.map((cook) => ({ model: CookModel, fields: cook })),
];
for (const [i, { model, fields }] of accounts.entries()) {
  let user = await UserModel.findOne({ username: fields.username });
  if (!user) {
    user = await saveAt(model, { ...fields, password }, daysAgo(60 - i * 3));
    created.users++;
  }
  users[fields.username] = user;
}

// Recipes, keyed by name
const recipes: Record<string, any> = {};
let recipeNumber = 0;
for (const chef of chefs) {
  const author = users[chef.username];
  for (const { instructions, ...recipe } of chef.recipes) {
    let saved = await RecipeModel.findOne({ author: author._id, name: recipe.name });
    if (!saved) {
      const fields = { ...recipe, instructions: instructions.join("\n"), source: "CHEF", author: author._id };
      saved = await saveAt(RecipeModel, fields, daysAgo(35 - recipeNumber * 2));
      created.recipes++;
    }
    recipes[recipe.name] = saved;
    recipeNumber++;
  }
}

for (const [i, [username, recipeName, rating, comment]] of reviews.entries()) {
  const fields = { author: users[username]._id, recipe: recipes[recipeName]._id };
  if (await ReviewModel.exists(fields)) continue;
  await saveAt(ReviewModel, { ...fields, rating, comment }, daysAgo(14 - i * 0.7));
  created.reviews++;
}

for (const [i, [username, recipeName]] of favorites.entries()) {
  const fields = { user: users[username]._id, recipe: recipes[recipeName]._id };
  if (await FavoriteModel.exists(fields)) continue;
  await saveAt(FavoriteModel, fields, daysAgo(12 - i));
  created.favorites++;
}

for (const [i, [username, chefUsername]] of follows.entries()) {
  const fields = { follower: users[username]._id, chef: users[chefUsername]._id };
  if (await FollowModel.exists(fields)) continue;
  await saveAt(FollowModel, fields, daysAgo(20 - i));
  created.follows++;
}

console.log("Created:", created);
if (created.users) console.log(`New accounts use the password "${PASSWORD}".`);
await mongoose.disconnect();
