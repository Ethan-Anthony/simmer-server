import "dotenv/config";
import express from "express";
import cors from "cors";
import session from "express-session";
import mongoose from "mongoose";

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

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", db: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

// TEMPORARY: checks that the session cookie survives between Vercel and Render.
// Call twice from the deployed client; count should go 1 then 2. Remove once auth works.
app.get("/api/session-test", (req, res) => {
  req.session["count"] = (req.session["count"] || 0) + 1;
  res.json({ count: req.session["count"] });
});

app.listen(process.env.PORT || 4000);
