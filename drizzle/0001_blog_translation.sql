BEGIN;

ALTER TABLE "Blog" ADD COLUMN "sourceHash" text;
UPDATE "Blog" SET "sourceHash" = encode(sha256(
  convert_to(title, 'UTF8') || decode('00', 'hex') || convert_to(content, 'UTF8')
), 'hex');
ALTER TABLE "Blog" ALTER COLUMN "sourceHash" SET NOT NULL;

CREATE TABLE "BlogTranslation" (
  "blogId" integer NOT NULL REFERENCES "Blog"(id) ON DELETE CASCADE,
  language text NOT NULL, stage text NOT NULL, title text NOT NULL, content text NOT NULL,
  lines jsonb NOT NULL, "sourceHash" text NOT NULL, revision uuid NOT NULL,
  editor text NOT NULL, "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("blogId", language, stage)
);

CREATE TABLE "BlogTranslationJob" (
  id uuid PRIMARY KEY, "blogId" integer NOT NULL REFERENCES "Blog"(id) ON DELETE CASCADE,
  owner text NOT NULL, model text NOT NULL, version integer NOT NULL, "sourceHash" text NOT NULL,
  lines jsonb NOT NULL, batch integer NOT NULL, attempt uuid, expires timestamp(3),
  "updatedAt" timestamp(3) NOT NULL
);
CREATE UNIQUE INDEX translation_job_blog ON "BlogTranslationJob" ("blogId");

CREATE TABLE "BlogTranslationAttempt" (
  id uuid PRIMARY KEY, "blogId" integer NOT NULL REFERENCES "Blog"(id) ON DELETE CASCADE,
  "sourceHash" text NOT NULL, "jobId" uuid NOT NULL, owner text NOT NULL,
  model text NOT NULL, batch integer NOT NULL, "createdAt" timestamp(3) NOT NULL DEFAULT now(),
  status text NOT NULL, "requestId" text, usage jsonb
);
CREATE INDEX translation_owner_date ON "BlogTranslationAttempt" (owner, "createdAt");
CREATE INDEX translation_blog_hash ON "BlogTranslationAttempt" ("blogId", "sourceHash");

COMMIT;
