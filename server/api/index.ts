import { Router } from "express";
import { authRouter } from "./auth.routes";
import { downloadRouter } from "./download.routes";
import { historyRouter } from "./history.routes";
import { settingsRouter } from "./settings.routes";
import { analyticsRouter } from "./analytics.routes";
import { adminRouter } from "./admin.routes";
import { aiRouter } from "./ai.routes";
import { systemRouter } from "./system.routes";
import { browserRouter } from "./browser.routes";
import { platformRouter } from "./platform.routes";
import { updateRouter } from "./update.routes";

const router = Router();

router.use("/auth", authRouter);
router.use("/downloads", downloadRouter);
router.use("/history", historyRouter);
router.use("/settings", settingsRouter);
router.use("/analytics", analyticsRouter);
router.use("/admin", adminRouter);
router.use("/ai", aiRouter);
router.use("/system", systemRouter);
router.use("/browser", browserRouter);
router.use("/platform", platformRouter);
router.use("/update", updateRouter);

export const apiRouter = router;
export default apiRouter;
