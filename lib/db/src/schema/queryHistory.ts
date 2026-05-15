import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const queryHistoryTable = pgTable("query_history", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // 'email' | 'url' | 'ip'
  query: text("query").notNull(),
  result: text("result"), // JSON string of result
  riskLevel: text("risk_level"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertQueryHistorySchema = createInsertSchema(queryHistoryTable).omit({ id: true, createdAt: true });
export type InsertQueryHistory = z.infer<typeof insertQueryHistorySchema>;
export type QueryHistory = typeof queryHistoryTable.$inferSelect;
