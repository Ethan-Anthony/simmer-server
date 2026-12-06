import mongoose from "mongoose";
import schema from "./schema";
const model = mongoose.model("RecipeModel", schema);
export default model;
