import mongoose from "mongoose";

// Fields of another user that are safe to show anyone (no email or phone).
export const PUBLIC_USER_FIELDS = "username firstName lastName role";

// Returns the signed-in user, or sends 401 and returns null.
export function requireCurrentUser(req, res) {
  const currentUser = req.session["currentUser"];
  if (!currentUser) {
    res.sendStatus(401);
    return null;
  }
  return currentUser;
}

// Turns a :userId param into a real id, allowing "current" for the signed-in user
// (same idea as Kambaz). Sends 401/404 and returns null if it can't.
export function resolveUserId(req, res) {
  let { userId } = req.params;
  if (userId === "current") {
    const currentUser = requireCurrentUser(req, res);
    if (!currentUser) return null;
    userId = String(currentUser._id);
  }
  if (!mongoose.isValidObjectId(userId)) {
    res.sendStatus(404);
    return null;
  }
  return userId;
}

// Like resolveUserId, but the id must be the signed-in user (for changing your own data).
export function resolveOwnUserId(req, res) {
  const userId = resolveUserId(req, res);
  if (!userId) return null;
  const currentUser = requireCurrentUser(req, res);
  if (!currentUser) return null;
  if (String(currentUser._id) !== userId) {
    res.sendStatus(403);
    return null;
  }
  return userId;
}

// Sends 404 and returns false if the id isn't a valid Mongo id.
export function validId(id, res) {
  if (!mongoose.isValidObjectId(id)) {
    res.sendStatus(404);
    return false;
  }
  return true;
}

// Only real web links (never javascript: or data: URLs), for websites and photos.
export const isWebUrl = (value) => typeof value === "string" && /^https?:\/\/\S+$/i.test(value.trim());

// Checks the optional profile fields someone typed. Returns a message to show, or null if fine.
export function invalidUserFields(body) {
  if (body.email && !/^\S+@\S+\.\S+$/.test(body.email)) return "Enter a valid email, like name@example.com";
  if (body.website && !isWebUrl(body.website)) return "Website must start with http:// or https://";
  return null;
}
