import model from "./model";

export default function ImagesDao() {
  const createImage = (image) => model.create(image);
  const findImageById = (imageId) => model.findById(imageId);
  return { createImage, findImageById };
}
