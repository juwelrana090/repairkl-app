/**
 * Unit tests for the XML sitemap pipeline (src/lib/seo/sitemapSource.ts),
 * robots.txt (src/app/robots.ts) and the shared post-visibility rule
 * (src/lib/posts/publicPosts.ts).
 *
 * Usage: npx tsx --test scripts/sitemap.test.ts   (or: npm run test:sitemap)
 *
 * Pure-logic tests only: buildSitemap / buildStaticEntries /
 * indexableCanonicals / robots take or produce plain data, and no query is
 * ever executed, so no database is needed. That the DB only returns eligible
 * rows is asserted on the shared publishedWhere() helper; end-to-end
 * DB → sitemap behavior is covered by the production verification instead.
 *
 * Env is pinned and modules load lazily in the setup test, because site.ts
 * and prisma.ts read env at import time and static imports would hoist
 * above that. The placeholder DATABASE_URL only satisfies the PrismaClient
 * constructor — no connection is ever made.
 */
import assert from "node:assert/strict";
import type { MetadataRoute } from "next";
import { test } from "node:test";

const CANONICAL_HOST = "https://repairkl.com";

type SitemapSourceMod = typeof import("../src/lib/seo/sitemapSource");
type PublicPostsMod = typeof import("../src/lib/posts/publicPosts");
type RobotsMod = typeof import("../src/app/robots");

let seo: SitemapSourceMod;
let posts: PublicPostsMod;
let robotsFn: RobotsMod["default"];
let SITE_URL: string;

test("setup: pin env, load modules", async () => {
  process.env.NEXT_PUBLIC_APP_URL = CANONICAL_HOST;
  process.env.DATABASE_URL ||=
    "postgresql://placeholder:placeholder@localhost:5432/placeholder";
  seo = await import("../src/lib/seo/sitemapSource");
  posts = await import("../src/lib/posts/publicPosts");
  robotsFn = (await import("../src/app/robots")).default;
  ({ SITE_URL } = await import("../src/lib/seo/site"));
});

/** Synthetic DB rows mirroring the live contents (5 active services, 2 posts). */
function fullSources(): {
  static: MetadataRoute.Sitemap;
  db: {
    services: { slug: string; updatedAt: Date }[];
    pages: { path: string; updatedAt: Date }[];
    blog: { slug: string; updatedAt: Date }[];
  };
} {
  const d = (iso: string) => new Date(iso);
  return {
    static: seo.buildStaticEntries(),
    db: {
      services: [
        { slug: "washing-machine-repair", updatedAt: d("2026-06-06T01:57:27.418Z") },
        { slug: "fridge-repair", updatedAt: d("2026-06-06T01:57:27.418Z") },
        { slug: "dryer-repair", updatedAt: d("2026-10-15T17:00:24.932Z") },
        { slug: "aircond-service", updatedAt: d("2026-06-06T01:57:27.418Z") },
        { slug: "aircond-installation", updatedAt: d("2026-06-06T01:57:27.418Z") },
      ],
      pages: [],
      blog: [
        { slug: "washing-machine-smells-what-to-do", updatedAt: d("2026-10-15T17:51:12.747Z") },
        { slug: "how-to-keep-your-fridge-running-longer", updatedAt: d("2026-10-15T17:51:11.303Z") },
      ],
    },
  };
}

/** The URL set served at https://repairkl.com/sitemap.xml (verified live). */
const LIVE_URLS = [
  "https://repairkl.com",
  "https://repairkl.com/our-services",
  "https://repairkl.com/about",
  "https://repairkl.com/faq",
  "https://repairkl.com/contact",
  "https://repairkl.com/privacy",
  "https://repairkl.com/terms",
  "https://repairkl.com/our-services/washing-machine-repair",
  "https://repairkl.com/our-services/fridge-repair",
  "https://repairkl.com/our-services/dryer-repair",
  "https://repairkl.com/our-services/aircond-service",
  "https://repairkl.com/our-services/aircond-installation",
  "https://repairkl.com/blog",
  "https://repairkl.com/blog/washing-machine-smells-what-to-do",
  "https://repairkl.com/blog/how-to-keep-your-fridge-running-longer",
];

test("SITE_URL is the canonical production origin", () => {
  assert.equal(SITE_URL, CANONICAL_HOST); // https, non-www, no path, no trailing slash
});

test("buildStaticEntries: exactly the 7 indexable canonical paths", () => {
  const entries = seo.buildStaticEntries();
  assert.deepEqual(
    entries.map((e) => e.url).sort(),
    [
      CANONICAL_HOST,
      `${CANONICAL_HOST}/about`,
      `${CANONICAL_HOST}/contact`,
      `${CANONICAL_HOST}/faq`,
      `${CANONICAL_HOST}/our-services`,
      `${CANONICAL_HOST}/privacy`,
      `${CANONICAL_HOST}/terms`,
    ],
  );
});

test("noindex pages never become sitemap entries", () => {
  const urls = new Set(seo.buildSitemap(fullSources()).map((e) => e.url));
  // noIndex in PAGE_META (onboarding, not-found) and auth-walled trees
  for (const banned of [
    "/onboarding",
    "/login",
    "/register",
    "/home",
    "/services",
    "/orders",
    "/profile",
    "/booking",
    "/search",
    "/admin",
    "/worker",
    "/support",
  ]) {
    assert.ok(!urls.has(`${CANONICAL_HOST}${banned}`), `${banned} leaked into the sitemap`);
  }
});

/** robots() returns a union-typed rule set; the deployed shape is the strict one. */
function primaryRule(robots: MetadataRoute.Robots): {
  userAgent: string;
  allow: string[];
  disallow: string[];
} {
  const list = Array.isArray(robots.rules) ? robots.rules : [robots.rules];
  const rule = list[0];
  assert.ok(rule && !Array.isArray(rule.userAgent));
  return {
    userAgent: rule.userAgent as string,
    allow: rule.allow as string[],
    disallow: rule.disallow as string[],
  };
}

test("indexableCanonicals matches the robots.txt Allow list exactly", () => {
  const allow = new Set(primaryRule(robotsFn()).allow);
  const indexable = seo.indexableCanonicals();
  assert.deepEqual(
    [...indexable].sort(),
    [...allow].sort(),
    "PAGE_META indexable canonicals and robots Allow list drifted apart",
  );
});

test("empty DB still ships static routes + service pages + blog index", () => {
  const entries = seo.buildSitemap({
    static: seo.buildStaticEntries(),
    db: { services: [], pages: [], blog: [] },
  });
  // 7 static + 5 service landings (SSG from serviceContent.ts) + /blog
  assert.equal(entries.length, 13);
  const urls = entries.map((e) => e.url);
  assert.ok(urls.includes(CANONICAL_HOST), "root must use the bare origin");
  assert.ok(urls.includes(`${CANONICAL_HOST}/blog`), "blog index renders an empty state, always live");
  for (const s of ["fridge-repair", "washing-machine-repair", "dryer-repair", "aircond-service", "aircond-installation"]) {
    assert.ok(urls.includes(`${CANONICAL_HOST}/our-services/${s}`), `missing /our-services/${s}`);
  }
});

test("with live-shaped sources the output matches the deployed sitemap exactly", () => {
  const entries = seo.buildSitemap(fullSources());
  assert.equal(entries.length, LIVE_URLS.length);
  assert.deepEqual(
    entries.map((e) => e.url).sort(),
    [...LIVE_URLS].sort(),
  );
});

test("no duplicate URLs", () => {
  const entries = seo.buildSitemap(fullSources());
  const urls = entries.map((e) => e.url);
  assert.equal(new Set(urls).size, urls.length);
});

test("every URL is absolute, on the canonical https host", () => {
  for (const { url } of seo.buildSitemap(fullSources())) {
    assert.ok(url.startsWith(`${CANONICAL_HOST}/`) || url === CANONICAL_HOST, `not absolute/canonical: ${url}`);
    assert.ok(!url.includes("http://"), `insecure URL: ${url}`);
    assert.ok(!url.includes("www."), `www URL: ${url}`);
    assert.ok(!url.includes("localhost"), `localhost URL: ${url}`);
  }
});

test("static routes carry no lastmod (no invented dates)", () => {
  const entries = seo.buildSitemap(fullSources());
  for (const e of entries.slice(0, 7)) {
    assert.ok(!("lastModified" in e) || e.lastModified === undefined, `fake date on ${e.url}`);
  }
});

test("service lastmod comes only from a matching DB row (slug or slug- suffix)", () => {
  const row = { slug: "fridge-repair", updatedAt: new Date("2026-06-06T01:57:27.418Z") };
  const suffixRow = { slug: "fridge-repair-compressor", updatedAt: new Date("2026-09-01T00:00:00.000Z") };
  const unrelatedRow = { slug: "oven-repair", updatedAt: new Date("2026-09-02T00:00:00.000Z") };
  const fridge = (rows: { slug: string; updatedAt: Date }[]) =>
    seo.buildSitemap({ static: [], db: { services: rows, pages: [], blog: [] } })
      .find((e) => e.url === `${CANONICAL_HOST}/our-services/fridge-repair`);

  const exact = fridge([row]);
  assert.ok(exact, "fridge-repair entry missing");
  assert.equal((exact.lastModified as Date).getTime(), row.updatedAt.getTime());

  // DB slugs carry suffixes (e.g. "fridge-repair-general") — they match too
  const suffix = fridge([suffixRow]);
  assert.equal((suffix!.lastModified as Date).getTime(), suffixRow.updatedAt.getTime());

  // an unrelated active row must not leak its date onto this page
  assert.ok(!("lastModified" in (fridge([unrelatedRow]) ?? {})));
});

test("blog posts carry their real updatedAt; the index never does", () => {
  const entries = seo.buildSitemap(fullSources());
  const post = entries.find((e) => e.url.endsWith("/blog/how-to-keep-your-fridge-running-longer"));
  assert.equal((post!.lastModified as Date).getTime(), new Date("2026-10-15T17:51:11.303Z").getTime());

  const index = entries.find((e) => e.url === `${CANONICAL_HOST}/blog`);
  assert.ok(!("lastModified" in index!) || index!.lastModified === undefined);
});

test("publishedWhere excludes drafts and scheduled (future-dated) posts by construction", () => {
  const where = posts.publishedWhere();
  assert.equal(where.status, "PUBLISHED"); // enum only has DRAFT | PUBLISHED
  const lte = (where.publishedAt as { lte: Date }).lte;
  assert.ok(lte instanceof Date, "publishedAt upper bound missing");
  assert.ok(Math.abs(Date.now() - lte.getTime()) < 5_000, "bound must be call-time now");
});

test("publishedWhere merges caller filters without weakening visibility", () => {
  const where = posts.publishedWhere({ slug: "some-post" });
  assert.equal(where.status, "PUBLISHED");
  assert.ok(where.publishedAt);
  assert.deepEqual((where as { slug?: string }).slug, "some-post");
});

test("URL hygiene: lowercase, no trailing slash, XML-safe charset", () => {
  for (const { url } of seo.buildSitemap(fullSources())) {
    assert.ok(!/[<>&'"]/.test(url), `XML-unsafe character in ${url}`);
    assert.ok(url === CANONICAL_HOST || !url.endsWith("/"), `trailing slash: ${url}`);
    const path = url.slice(CANONICAL_HOST.length);
    if (!path) continue; // bare origin
    assert.equal(path, path.toLowerCase(), `uppercase in ${url}`);
    assert.match(path, /^\/[a-z0-9-/]*$/, `unexpected character in ${url}`);
  }
});

test("changeFrequency is protocol-valid and priority is in range", () => {
  const allowed = ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"];
  for (const e of seo.buildSitemap(fullSources())) {
    if (e.changeFrequency !== undefined) assert.ok(allowed.includes(e.changeFrequency), `bad changefreq on ${e.url}`);
    if (e.priority !== undefined) assert.ok(e.priority >= 0 && e.priority <= 1, `bad priority on ${e.url}`);
  }
});

test("URL count is far below the 50,000-URL protocol limit", () => {
  assert.ok(seo.buildSitemap(fullSources()).length < 50_000);
  // small site: a sitemap index would be unjustified complexity
  assert.ok(seo.buildSitemap(fullSources()).length < 100);
});

test("robots.txt points at the canonical sitemap URL", () => {
  const robots = robotsFn();
  assert.equal(robots.sitemap, `${CANONICAL_HOST}/sitemap.xml`);
  assert.equal(primaryRule(robots).userAgent, "*");
});

test("no sitemap URL is robots-Disallowed", () => {
  const disallow = primaryRule(robotsFn()).disallow;
  for (const { url } of seo.buildSitemap(fullSources())) {
    const path = url === CANONICAL_HOST ? "/" : url.slice(CANONICAL_HOST.length);
    for (const d of disallow) {
      assert.ok(!path.startsWith(d), `${path} is both in the sitemap and Disallowed by ${d}`);
    }
  }
});
