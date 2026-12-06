import mongoose from "mongoose";

// A photo a chef uploaded for a recipe. Stored in MongoDB itself, because the
// server's disk on Render is wiped on every deploy. Kept small (see MAX_BYTES in routes).
const imageSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "UserModel", required: true },
  },
  { collection: "images", timestamps: true }
);
export default imageSchema;
