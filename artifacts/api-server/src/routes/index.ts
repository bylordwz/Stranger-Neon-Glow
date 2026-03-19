import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import queueRouter from "./queue";
import roomsRouter from "./rooms";
import conversationsRouter from "./conversations";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/queue", queueRouter);
router.use("/rooms", roomsRouter);
router.use("/conversations", conversationsRouter);
router.use("/admin", adminRouter);

export default router;
