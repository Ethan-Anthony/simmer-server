import express from "express";
import ImagesDao from "./dao";
import { requireCurrentUser, validId } from "../util";

// Photos only, and small enough to keep the database light.
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 2 * 1024 * 1024;

export default function ImageRoutes(app) {
  const dao = ImagesDao();

  // The body is the raw file; its type comes from the Content-Type header.
  const readImage = express.raw({ type: "image/*", limit: MAX_BYTES });

  const uploadImage = async (req, res) => {
    const currentUser = requireCurrentUser(req, res);
    if (!currentUser) return;
    if (currentUser.role !== "CHEF") {
      res.status(403).json({ message: "Only chefs can upload photos" });
      return;
    }
    const contentType = req.headers["content-type"];
    if (!TYPES.includes(contentType) || !Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ message: "Upload a JPEG, PNG, WebP or GIF image" });
      return;
    }
    const image = await dao.createImage({ data: req.body, contentType, owner: currentUser._id });
    res.json({ _id: image._id });
  };

  const findImage = async (req, res) => {
    const { imageId } = req.params;
    if (!validId(imageId, res)) return;
    const image = await dao.findImageById(imageId);
    if (!image) {
      res.sendStatus(404);
      return;
    }
    // An image never changes once uploaded, so browsers can cache it for good.
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    res.type(image.contentType).send(image.data);
  };

  // Too big -> a 413 with a readable message instead of the generic 500.
  const tooLarge = (err, req, res, next) => {
    if (err?.type === "entity.too.large") {
      res.status(413).json({ message: "Photo must be 2 MB or smaller" });
      return;
    }
    next(err);
  };

  app.post("/api/images", readImage, uploadImage, tooLarge);
  app.get("/api/images/:imageId", findImage);
}
