import mongoose from "mongoose";
import schema from "./schema";
const model = mongoose.model("FavoriteModel", schema);
export default model;
