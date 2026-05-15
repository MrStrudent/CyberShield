import { Router } from "express";
import { db, queryHistoryTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { DeleteHistoryEntryParams } from "@workspace/api-zod";

const router = Router();

router.get("/history", async (req, res) => {
  const entries = await db
    .select()
    .from(queryHistoryTable)
    .orderBy(desc(queryHistoryTable.createdAt))
    .limit(200);

  res.json(
    entries.map((e) => ({
      id: e.id,
      type: e.type,
      query: e.query,
      result: e.result,
      riskLevel: e.riskLevel,
      createdAt: e.createdAt.toISOString(),
    }))
  );
});

router.delete("/history", async (req, res) => {
  await db.delete(queryHistoryTable);
  res.json({ message: "History cleared" });
});

router.delete("/history/:id", async (req, res) => {
  const parsed = DeleteHistoryEntryParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid history entry ID" });
    return;
  }

  await db.delete(queryHistoryTable).where(eq(queryHistoryTable.id, parsed.data.id));
  res.json({ message: "Entry deleted" });
});

export default router;
