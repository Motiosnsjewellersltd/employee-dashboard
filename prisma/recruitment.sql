-- CreateTable
CREATE TABLE IF NOT EXISTS "RecruitmentCandidate" (
    "id" TEXT NOT NULL,
    "applicationNumber" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "email" TEXT,
    "position" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "branch" TEXT NOT NULL,
    "profile" JSONB NOT NULL,
    "emailConsent" BOOLEAN NOT NULL DEFAULT false,
    "whatsappConsent" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "version" INTEGER NOT NULL DEFAULT 1,
    "employeeId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdByName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "RecruitmentCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "RecruitmentInterview" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "interviewer" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "remarks" TEXT NOT NULL DEFAULT '',
    "recommendation" TEXT NOT NULL DEFAULT '',
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecruitmentInterview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "RecruitmentEvent" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "toEmail" TEXT,
    "toMobile" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "actorName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecruitmentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "RecruitmentDelivery" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "providerId" TEXT,
    "detail" TEXT,
    "attemptedAt" TIMESTAMP(3),
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecruitmentDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "RecruitmentFile" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "fileData" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecruitmentFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "RecruitmentIntakeLink" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdByName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruitmentIntakeLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "RecruitmentIntakeLimit" (
    "id" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruitmentIntakeLimit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "RecruitmentCandidate_applicationNumber_key" ON "RecruitmentCandidate"("applicationNumber");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "RecruitmentCandidate_employeeId_key" ON "RecruitmentCandidate"("employeeId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RecruitmentCandidate_mobile_idx" ON "RecruitmentCandidate"("mobile");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RecruitmentCandidate_status_deletedAt_idx" ON "RecruitmentCandidate"("status", "deletedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RecruitmentCandidate_createdAt_idx" ON "RecruitmentCandidate"("createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RecruitmentInterview_scheduledAt_cancelledAt_idx" ON "RecruitmentInterview"("scheduledAt", "cancelledAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "RecruitmentEvent_dedupeKey_key" ON "RecruitmentEvent"("dedupeKey");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RecruitmentEvent_candidateId_createdAt_idx" ON "RecruitmentEvent"("candidateId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RecruitmentDelivery_status_createdAt_idx" ON "RecruitmentDelivery"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "RecruitmentDelivery_eventId_channel_key" ON "RecruitmentDelivery"("eventId", "channel");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RecruitmentFile_candidateId_idx" ON "RecruitmentFile"("candidateId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "RecruitmentIntakeLink_token_key" ON "RecruitmentIntakeLink"("token");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RecruitmentIntakeLimit_expiresAt_idx" ON "RecruitmentIntakeLimit"("expiresAt");

-- AddForeignKey
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecruitmentInterview_candidateId_fkey' AND conrelid = '"RecruitmentInterview"'::regclass) THEN ALTER TABLE "RecruitmentInterview" ADD CONSTRAINT "RecruitmentInterview_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "RecruitmentCandidate"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

-- AddForeignKey
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecruitmentEvent_candidateId_fkey' AND conrelid = '"RecruitmentEvent"'::regclass) THEN ALTER TABLE "RecruitmentEvent" ADD CONSTRAINT "RecruitmentEvent_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "RecruitmentCandidate"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

-- AddForeignKey
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecruitmentDelivery_eventId_fkey' AND conrelid = '"RecruitmentDelivery"'::regclass) THEN ALTER TABLE "RecruitmentDelivery" ADD CONSTRAINT "RecruitmentDelivery_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "RecruitmentEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

-- AddForeignKey
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecruitmentFile_candidateId_fkey' AND conrelid = '"RecruitmentFile"'::regclass) THEN ALTER TABLE "RecruitmentFile" ADD CONSTRAINT "RecruitmentFile_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "RecruitmentCandidate"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

