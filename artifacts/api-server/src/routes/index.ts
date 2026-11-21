import { Router, type IRouter } from "express";
import healthRouter from "./health";
import windowTrackerRouter from "./window-tracker";

const router: IRouter = Router();

router.use(healthRouter);
router.use(windowTrackerRouter);

export default router;
