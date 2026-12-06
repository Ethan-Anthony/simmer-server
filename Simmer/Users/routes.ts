import mongoose from "mongoose";
import UsersDao from "./dao";
import { ROLES } from "./model";
import { invalidUserFields } from "../util";

export default function UserRoutes(app) {
  const dao = UsersDao();

  // Fields a client may never set directly.
  const stripProtectedFields = (body) => {
    const { _id, username, role, createdAt, updatedAt, ...rest } = body;
    return rest;
  };

  const register = async (req, res) => {
    const { password, role } = req.body;
    const username = String(req.body.username ?? "").trim();
    if (!username || !password) {
      res.status(400).json({ message: "Username and password are required" });
      return;
    }
    if (!ROLES.includes(role)) {
      res.status(400).json({ message: "Choose a role: Cook or Chef" });
      return;
    }
    const invalid = invalidUserFields(req.body);
    if (invalid) {
      res.status(400).json({ message: invalid });
      return;
    }
    const existing = await dao.findUserByUsername(username);
    if (existing) {
      res.status(400).json({ message: "Username already taken" });
      return;
    }
    const currentUser = await dao.createUser({
      ...stripProtectedFields(req.body),
      username,
      role,
    });
    req.session["currentUser"] = currentUser;
    res.json(currentUser);
  };

  const signin = async (req, res) => {
    const { password } = req.body;
    const username = String(req.body.username ?? "").trim();
    if (!username || !password) {
      res.status(400).json({ message: "Username and password are required" });
      return;
    }
    const currentUser = await dao.findUserByCredentials(username, password);
    if (!currentUser) {
      res.status(401).json({ message: "Invalid username or password" });
      return;
    }
    req.session["currentUser"] = currentUser;
    res.json(currentUser);
  };

  const signout = (req, res) => {
    req.session.destroy(() => res.sendStatus(200));
  };

  const profile = (req, res) => {
    const currentUser = req.session["currentUser"];
    if (!currentUser) {
      res.sendStatus(401);
      return;
    }
    res.json(currentUser);
  };

  const findUsers = async (req, res) => {
    const { role } = req.query;
    if (!ROLES.includes(role)) {
      res.status(400).json({ message: "role must be COOK or CHEF" });
      return;
    }
    const users = await dao.findUsersByRole(role);
    res.json(users);
  };

  // Owners see everything about themselves; everyone else gets public fields only.
  const findUserById = async (req, res) => {
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) {
      res.sendStatus(404);
      return;
    }
    const currentUser = req.session["currentUser"];
    const isOwner = currentUser && String(currentUser._id) === userId;
    const user = isOwner
      ? await dao.findUserById(userId)
      : await dao.findPublicUserById(userId);
    if (!user) {
      res.sendStatus(404);
      return;
    }
    res.json(user);
  };

  // Only the signed-in owner can update, and never their username or role.
  const updateUser = async (req, res) => {
    const { userId } = req.params;
    const currentUser = req.session["currentUser"];
    if (!currentUser) {
      res.sendStatus(401);
      return;
    }
    if (String(currentUser._id) !== userId) {
      res.sendStatus(403);
      return;
    }
    const invalid = invalidUserFields(req.body);
    if (invalid) {
      res.status(400).json({ message: invalid });
      return;
    }
    await dao.updateUser(userId, currentUser.role, stripProtectedFields(req.body));
    const updatedUser = await dao.findUserById(userId);
    req.session["currentUser"] = updatedUser;
    res.json(updatedUser);
  };

  app.post("/api/users/register", register);
  app.post("/api/users/signin", signin);
  app.post("/api/users/signout", signout);
  app.get("/api/users/profile", profile);
  app.get("/api/users", findUsers);
  app.get("/api/users/:userId", findUserById);
  app.put("/api/users/:userId", updateUser);
}
