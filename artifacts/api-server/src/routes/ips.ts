import { Router } from "express";
import { lookupIp } from "../services/ipService";
import { db, queryHistoryTable } from "@workspace/db";
import { LookupIpBody } from "@workspace/api-zod";

const router = Router();

router.post("/ips/lookup", async (req, res) => {
  const parsed = LookupIpBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { ip } = parsed.data;
  const result = await lookupIp(ip);

  // Determine risk level
  let riskLevel = "low";
  if (result.abuseScore !== null) {
    if (result.abuseScore >= 75) riskLevel = "high";
    else if (result.abuseScore >= 25) riskLevel = "medium";
  }

  // Save to history
  await db.insert(queryHistoryTable).values({
    type: "ip",
    query: ip,
    result: JSON.stringify(result),
    riskLevel,
  });

  res.json(result);
});

export default router;
