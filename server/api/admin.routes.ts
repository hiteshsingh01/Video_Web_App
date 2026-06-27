import { Router, Request, Response, NextFunction } from "express";
import { UserRepository } from "../database/user.repository";
import { authenticate, authorizeAdmin } from "../auth/auth.middleware";
import { AppError, ErrorCode } from "../utils/errors";

const router = Router();

// Secure entire admin route
router.use(authenticate, authorizeAdmin);

// Get list of all users
router.get("/users", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await UserRepository.findAll();
    res.json(users);
  } catch (error) {
    next(error);
  }
});

// Delete a user
router.delete("/users/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (id === req.user?.userId) {
      throw new AppError(ErrorCode.AUTH_FORBIDDEN, "Administrators cannot delete their own profile.", 400);
    }
    await UserRepository.delete(id);
    res.json({ success: true, message: "User account deleted successfully." });
  } catch (error) {
    next(error);
  }
});

export const adminRouter = router;
