BEGIN;
SELECT 1 AS locked FROM pg_advisory_xact_lock(164902829);
LOCK TABLE "RecruitmentCandidate" IN ACCESS EXCLUSIVE MODE;
ALTER TABLE "RecruitmentCandidate" ADD COLUMN IF NOT EXISTS "publicApplicationNumber" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "RecruitmentCandidate_publicApplicationNumber_key" ON "RecruitmentCandidate"("publicApplicationNumber");
CREATE TABLE IF NOT EXISTS "RecruitmentSequence" ("id" TEXT NOT NULL PRIMARY KEY,"value" INTEGER NOT NULL DEFAULT 0);
INSERT INTO "RecruitmentSequence"("id","value") VALUES ('applications',0) ON CONFLICT ("id") DO NOTHING;
UPDATE "RecruitmentSequence" SET "value"=GREATEST("value",COALESCE((SELECT MAX(split_part("publicApplicationNumber",'-',3)::INTEGER) FROM "RecruitmentCandidate" WHERE "publicApplicationNumber" ~ '^MSJCN-[0-9]{4}-[0-9]{5,}$'),0)) WHERE "id"='applications';
DO $$
DECLARE candidate_row RECORD; number_value INTEGER;
BEGIN
 FOR candidate_row IN SELECT "id","createdAt" FROM "RecruitmentCandidate" WHERE "publicApplicationNumber" IS NULL ORDER BY "createdAt","id" LOOP
  UPDATE "RecruitmentSequence" SET "value"="value"+1 WHERE "id"='applications' RETURNING "value" INTO number_value;
  UPDATE "RecruitmentCandidate" SET "publicApplicationNumber"='MSJCN-'||to_char(candidate_row."createdAt" + interval '5 hours 30 minutes','YYYY')||'-'||lpad(number_value::TEXT,GREATEST(5,length(number_value::TEXT)),'0') WHERE "id"=candidate_row."id";
 END LOOP;
END $$;
COMMIT;
