import { Router, Request, Response, NextFunction } from "express";
import { HistoryRepository } from "../database/history.repository";
import { authenticate } from "../auth/auth.middleware";
import { AppError, ErrorCode } from "../utils/errors";

const router = Router();

router.use(authenticate);

// Get user download history logs
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const history = await HistoryRepository.findByUserId(userId);
    res.json(history);
  } catch (error) {
    next(error);
  }
});

// Delete specific history log record
router.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    // In real life, verify ownership before deleting
    await HistoryRepository.delete(id);
    res.json({ success: true, message: "History log deleted successfully." });
  } catch (error) {
    next(error);
  }
});

// Clear all history log records for user
router.post("/clear", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    await HistoryRepository.clearAllByUserId(userId);
    res.json({ success: true, message: "All history logs cleared." });
  } catch (error) {
    next(error);
  }
});

export const historyRouter = router;
