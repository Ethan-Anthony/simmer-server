import "dotenv/config";
import express from "express";
import cors from "cors";
import session from "express-session";
import mongoose from "mongoose";
import UserRoutes from "./Simmer/Users/routes";
import RecipeRoutes from "./Simmer/Recipes/routes";
import ReviewRoutes from "./Simmer/Reviews/routes";
import FavoriteRoutes from "./Simmer/Favorites/routes";
import FollowRoutes from "./Simmer/Follows/routes";
import FeedRoutes from "./Simmer/Feeds/routes";
import CuisineRoutes from "./Simmer/Cuisines/routes";
import ImageRoutes from "./Simmer/Images/routes";

const CONNECTION_STRING =
  process.env.DATABASE_CONNECTION_STRING || "mongodb://127.0.0.1:27017/simmer";
await mongoose.connect(CONNECTION_STRING);

const app = express();
app.use(cors({
  credentials: true,
  origin: (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, ""),
}));
const sessionOptions: session.SessionOptions = {
  secret: process.env.SESSION_SECRET || "simmer",
  resave: false,
  saveUninitialized: false,
};
if (process.env.SERVER_ENV !== "development") {
  sessionOptions.proxy = true;
  sessionOptions.cookie = {
    sameSite: "none",
    secure: true,
  };
}
app.use(session(sessionOptions));
app.use(express.json());
UserRoutes(app);
RecipeRoutes(app);
ReviewRoutes(app);
FavoriteRoutes(app);
FollowRoutes(app);
FeedRoutes(app);
CuisineRoutes(app);
ImageRoutes(app);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", db: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

// Turn Mongoose validation errors (bad enum value, missing required field)
// into a 400 with a readable message instead of a 500 stack trace.
app.use((err, req, res, next) => {
  if (err instanceof mongoose.Error.ValidationError) {
    const message = Object.values(err.errors).map((e) => e.message).join(", ");
    res.status(400).json({ message });
    return;
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
});

app.listen(process.env.PORT || 4000);
