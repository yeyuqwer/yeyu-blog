ALTER TABLE "Blog" ADD COLUMN IF NOT EXISTS "sourceHash" text;

CREATE FUNCTION blog_source_hash(title text, content text) RETURNS text
LANGUAGE sql AS $$
  SELECT encode(sha256(
    convert_to(title, 'UTF8') || decode('00', 'hex') || convert_to(content, 'UTF8')
  ), 'hex')
$$;

UPDATE "Blog" SET "sourceHash" = blog_source_hash(title, content) WHERE "sourceHash" IS NULL;
ALTER TABLE "Blog" ALTER COLUMN "sourceHash" SET NOT NULL;

CREATE FUNCTION sync_blog_source_hash() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW."sourceHash" := blog_source_hash(NEW.title, NEW.content);
  RETURN NEW;
END;
$$;

CREATE TRIGGER sync_blog_source_hash
BEFORE INSERT OR UPDATE OF title, content ON "Blog"
FOR EACH ROW EXECUTE FUNCTION sync_blog_source_hash();

CREATE TABLE IF NOT EXISTS "BlogTranslation" (
  "blogId" integer NOT NULL REFERENCES "Blog"(id) ON DELETE CASCADE,
  language text NOT NULL, stage text NOT NULL, title text NOT NULL, content text NOT NULL,
  lines jsonb NOT NULL, "sourceHash" text NOT NULL, revision uuid NOT NULL,
  editor text NOT NULL, "updatedAt" timestamp(3) NOT NULL,
  PRIMARY KEY ("blogId", language, stage)
);

CREATE TABLE IF NOT EXISTS "BlogTranslationJob" (
  id uuid PRIMARY KEY, "blogId" integer NOT NULL REFERENCES "Blog"(id) ON DELETE CASCADE,
  owner text NOT NULL, model text NOT NULL, version integer NOT NULL, "sourceHash" text NOT NULL,
  lines jsonb NOT NULL, batch integer NOT NULL, attempt uuid, expires timestamp(3),
  "updatedAt" timestamp(3) NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS translation_job_blog ON "BlogTranslationJob" ("blogId");

CREATE TABLE IF NOT EXISTS "BlogTranslationAttempt" (
  id uuid PRIMARY KEY, "blogId" integer NOT NULL REFERENCES "Blog"(id) ON DELETE CASCADE,
  "sourceHash" text NOT NULL, "jobId" uuid NOT NULL, owner text NOT NULL,
  model text NOT NULL, batch integer NOT NULL, "createdAt" timestamp(3) NOT NULL DEFAULT now(),
  status text NOT NULL, "requestId" text, usage jsonb
);
CREATE INDEX IF NOT EXISTS translation_owner_date ON "BlogTranslationAttempt" (owner, "createdAt");
CREATE INDEX IF NOT EXISTS translation_blog_hash ON "BlogTranslationAttempt" ("blogId", "sourceHash");
