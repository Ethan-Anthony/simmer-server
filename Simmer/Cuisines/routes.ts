import CuisinesDao from "./dao";

export default function CuisineRoutes(app) {
  const dao = CuisinesDao();

  const findCuisines = async (req, res) => {
    try {
      const cuisines = await dao.findCuisines();
      res.json(cuisines);
    } catch (error) {
      console.error(error);
      res.status(502).json({ message: "Couldn't reach TheMealDB" });
    }
  };

  app.get("/api/cuisines", findCuisines);
}
