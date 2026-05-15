import { Router } from "express";
import { db, queryHistoryTable } from "@workspace/db";
import { desc, count, sql } from "drizzle-orm";

const router = Router();

router.get("/dashboard/stats", async (req, res) => {
  const all = await db.select().from(queryHistoryTable);

  const totalScans = all.length;
  const emailBreaches = all.filter(
    (e) => e.type === "email" && e.riskLevel === "high"
  ).length;
  const maliciousUrls = all.filter(
    (e) => e.type === "url" && (e.riskLevel === "high" || e.riskLevel === "medium")
  ).length;
  const abusiveIps = all.filter(
    (e) => e.type === "ip" && (e.riskLevel === "high" || e.riskLevel === "medium")
  ).length;
  const safeScans = all.filter((e) => e.riskLevel === "low").length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const scansToday = all.filter((e) => new Date(e.createdAt) >= today).length;
  const threatRate = totalScans > 0
    ? parseFloat(((totalScans - safeScans) / totalScans * 100).toFixed(1))
    : 0;

  res.json({
    totalScans,
    emailBreaches,
    maliciousUrls,
    abusiveIps,
    safeScans,
    scansToday,
    threatRate,
  });
});

router.get("/dashboard/recent-threats", async (req, res) => {
  const recent = await db
    .select()
    .from(queryHistoryTable)
    .orderBy(desc(queryHistoryTable.createdAt))
    .limit(10);

  res.json(
    recent.map((e) => ({
      id: e.id,
      type: e.type,
      query: e.query,
      riskLevel: e.riskLevel ?? "unknown",
      createdAt: e.createdAt.toISOString(),
    }))
  );
});

router.get("/dashboard/threat-breakdown", async (req, res) => {
  const all = await db.select().from(queryHistoryTable);

  const emailCount = all.filter((e) => e.type === "email").length;
  const urlCount = all.filter((e) => e.type === "url").length;
  const ipCount = all.filter((e) => e.type === "ip").length;

  res.json([
    { name: "Email Breaches", value: emailCount, color: "#ef4444" },
    { name: "URL Scans", value: urlCount, color: "#f59e0b" },
    { name: "IP Lookups", value: ipCount, color: "#06b6d4" },
  ]);
});

export default router;
