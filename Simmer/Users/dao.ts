import bcrypt from "bcrypt";
import mongoose from "mongoose";
import model, { CookModel, ChefModel } from "./model";

const SALT_ROUNDS = 10;
const PRIVATE_FIELDS = "-email -phone";

export default function UsersDao() {
  const modelForRole = (role): mongoose.Model<any> =>
    role === "CHEF" ? ChefModel : CookModel;

  const findUserById = (userId) => model.findById(userId);
  const findPublicUserById = (userId) =>
    model.findById(userId).select(PRIVATE_FIELDS);
  const findUserByUsername = (username) => model.findOne({ username });
  const findUsersByRole = (role) =>
    model.find({ role }).select(PRIVATE_FIELDS).sort({ createdAt: -1 });

  const findUserByCredentials = async (username, password) => {
    const user = await model.findOne({ username }).select("+password");
    if (!user) return null;
    const matches = await bcrypt.compare(password, user.password);
    if (!matches) return null;
    return model.findById(user._id);
  };

  const createUser = async (user) => {
    const password = await bcrypt.hash(user.password, SALT_ROUNDS);
    const created = await modelForRole(user.role).create({ ...user, password });
    return model.findById(created._id);
  };

  const updateUser = async (userId, role, user) => {
    const updates = { ...user };
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, SALT_ROUNDS);
    } else {
      delete updates.password;
    }
    return modelForRole(role).updateOne(
      { _id: userId },
      { $set: updates },
      { runValidators: true }
    );
  };

  return {
    findUserById, findPublicUserById, findUserByUsername, findUsersByRole,
    findUserByCredentials, createUser, updateUser,
  };
}
