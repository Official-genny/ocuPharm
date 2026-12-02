import express from "express";

import authRoutes from "./routes/authRoutes.js";
import sessionMiddleware from "./middleware/session.js";
import medicationRoutes from "./routes/medicationRoutes.js";
import labelRoutes from "./routes/labelRoutes.js";
import adverseEventRoutes from "./routes/adverseEventRoutes.js";
import medicationAnalyticsRoutes from "./routes/medicationAnalyticsRoutes.js";

//Declaring express application and the port it would run on
const app = express();

app.set("trust proxy", process.env.NODE_ENV === "production" ? 1 : false);
app.use(express.json({ limit: "10kb" }));
app.use(sessionMiddleware);
app.use("/api/v1/auth", authRoutes);


//mounting the created apps

app.use("/api/v1/medications", medicationRoutes);
app.use("/api/v1/medications", labelRoutes);
app.use("/api/v1/medications", adverseEventRoutes);
app.use("/api/v1/medications", medicationAnalyticsRoutes);

//Added a health endpoint to check if the server is running 
app.get("/health", (req, res) =>{
    res.json({status: 'OK'})
});


export default app;


