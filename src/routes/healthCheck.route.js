import { healthCheck } from "../controllers/healthCheck.controller.js";

import { Router } from "express";
const healthCheckRouter = Router();

healthCheckRouter.route("/").get(healthCheck);

export default healthCheckRouter;
