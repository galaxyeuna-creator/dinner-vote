import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const votes = pgTable(
  "votes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    voterId: text("voter_id").notNull(),
    choiceId: text("choice_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("votes_voter_id_unique").on(table.voterId),
    index("votes_choice_id_idx").on(table.choiceId),
    check("votes_choice_id_check", sql`${table.choiceId} in ('r1', 'r2', 'r3', 'r4', 'r5')`),
  ],
);
