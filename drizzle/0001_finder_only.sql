ALTER TABLE "messages" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sites" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "messages" CASCADE;--> statement-breakpoint
DROP TABLE "sites" CASCADE;--> statement-breakpoint
DROP INDEX "leads_status_idx";--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "dismissed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "leads_category_idx" ON "leads" USING btree ("category");--> statement-breakpoint
CREATE INDEX "leads_created_at_idx" ON "leads" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "sent_at";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "sent_via";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "replied_at";--> statement-breakpoint
DROP TYPE "public"."contact_channel";--> statement-breakpoint
DROP TYPE "public"."lead_status";