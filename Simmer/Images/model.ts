import mongoose from "mongoose";
import schema from "./schema";
const model = mongoose.model("ImageModel", schema);
export default model;
