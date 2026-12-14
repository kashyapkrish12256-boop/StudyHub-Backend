import {} from "../validators/validator.js";
import { Router } from "express";
import { verifyJwt } from "../middlewares/verifyJWT.js";
import { validate } from "../middlewares/validator.middleware.js";
import { dashboard } from "../controllers/dashboar.controller.js";
const dashboardRouter = Router();

dashboardRouter.route("/").get(verifyJwt,dashboard);


export {dashboardRouter};