import express from "express";
import getAdverseEvents from "../controllers/adverseEventController.js";

const router = express.Router();

router.get("/:rxcui/events", getAdverseEvents);

export default router;
