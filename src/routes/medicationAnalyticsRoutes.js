import express from "express";
import getMedicationAnalytics from "../controllers/medicationAnalyticsController.js";

const router = express.Router();

router.get("/:rxcui/analytics", getMedicationAnalytics);

export default router;
