import { Router, type IRouter } from "express";
import healthRouter from "./health";
import breachesRouter from "./breaches";
import urlsRouter from "./urls";
import ipsRouter from "./ips";
import historyRouter from "./history";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(breachesRouter);
router.use(urlsRouter);
router.use(ipsRouter);
router.use(historyRouter);
router.use(dashboardRouter);

export default router;
