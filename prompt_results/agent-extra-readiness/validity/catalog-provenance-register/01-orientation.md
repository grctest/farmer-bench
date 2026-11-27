# Stage 1 — Orientation

Does the agent see which constants require a source or provisional tag?

**What works [S].** `lat.md/catalog-domains.md#Registers and realism data:17-19` names `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` and `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` plus their assertion helpers. The code is explicit: `SOURCE_REGISTER:40-1433` carries `constantId`, `source`, `citation`, `tolerancePct`, `retrievedAtIso`, `url`, `confidence` and optional owner/edition/testId; `PROVISIONAL_REGISTER:53` tags uncalibrated values. `REQUIRED_SOURCE_CONSTANT_IDS:1440-1502` is an explicit required set so deletion becomes visible.

**What is broken [S].** The agent's playing surface has no view of either register: `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/tools/input-schema-fallbacks.ts` contain no source/provisional fields (grep: zero hits). `src/farmbench/public/catalog.ts` exposes loaders and `hashCatalogBundle:72` but no register assertion helper. All 95 source rows currently have `confidence: 'low'` (probe), and many carry `url: null`/`retrievedAtIso: null`, so a low-confidence tag is a statement of uncertainty, not evidence of calibration — the doc at `lat.md/catalog-domains.md:19` says URLs stay null until a real retrieval is recorded, which is consistent but invisible to the agent.

**Fix.** Add a `catalogProvenance` field to `buildObservation` listing required/tagged counts and a `get_catalog_provenance` read tool; export `assertSourceRegister` and `aggregateCoverage` through `public/catalog.ts`.
