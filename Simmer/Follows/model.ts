import mongoose from "mongoose";
import schema from "./schema";
const model = mongoose.model("FollowModel", schema);
export default model;
