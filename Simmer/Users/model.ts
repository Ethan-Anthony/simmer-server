import mongoose from "mongoose";
import schema, { cookSchema, chefSchema } from "./schema";

const model = mongoose.model("UserModel", schema);
export const CookModel = model.discriminator("CookModel", cookSchema, "COOK");
export const ChefModel = model.discriminator("ChefModel", chefSchema, "CHEF");
export const ROLES = ["COOK", "CHEF"];

export default model;
