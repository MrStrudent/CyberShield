import { Router } from "express";
import { checkEmailBreaches } from "../services/breachService";
import { db, queryHistoryTable } from "@workspace/db";
import { CheckEmailBreachBody } from "@workspace/api-zod";

const router = Router();

router.post("/breaches/check", async (req, res) => {
  const parsed = CheckEmailBreachBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { email } = parsed.data;
  const result = await checkEmailBreaches(email);

  // Save to history
  await db.insert(queryHistoryTable).values({
    type: "email",
    query: email,
    result: JSON.stringify(result),
    riskLevel: result.breached ? "high" : "low",
  });

  res.json(result);
});

export default router;
