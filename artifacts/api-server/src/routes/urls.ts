import { Router } from "express";
import { analyzeUrl } from "../services/virustotalService";
import { db, queryHistoryTable } from "@workspace/db";
import { AnalyzeUrlBody } from "@workspace/api-zod";

const router = Router();

router.post("/urls/analyze", async (req, res) => {
  const parsed = AnalyzeUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { url } = parsed.data;
  const result = await analyzeUrl(url);

  // Save to history
  await db.insert(queryHistoryTable).values({
    type: "url",
    query: url,
    result: JSON.stringify(result),
    riskLevel: result.riskLevel,
  });

  res.json(result);
});

export default router;
