import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const leads = pgTable("leads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  address: text("address").notNull(),
  addressLat: text("address_lat").notNull(),
  addressLng: text("address_lng").notNull(),
  energyConsultant: text("energy_consultant").notNull(),
  consultantPhone: text("consultant_phone").notNull(),
  consultantEmail: text("consultant_email").notNull(),
  utilityProvider: text("utility_provider").notNull(),
  rateType: text("rate_type").notNull(),
  averageBill: text("average_bill").notNull(),
  systemAddon: text("system_addon").notNull(),
  systemRemoval: text("system_removal").notNull(),
  usageInfoFiles: text("usage_info_files").array(),
  discountType: text("discount_type").notNull(),
  discountProofFiles: text("discount_proof_files").array(),
  proposalNotes: text("proposal_notes").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertLeadSchema = createInsertSchema(leads).omit({
  id: true,
  createdAt: true,
});

export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leads.$inferSelect;
