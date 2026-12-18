# Stage 2 - Bundle build

**Stage question:** from a `--seed 1` season, is a catalog bundle built with a
canonical hash?

## Stage contract

`lat.md/catalog.md` (§Catalog bundle) and `lat.md/catalog-loaders.md` say
`src/farmbench/catalog/loader.ts#loadCatalogBundle` reads every domain JSON,
`src/farmbench/catalog/loader.ts#buildCatalogBundle` validates cross-references and
attaches a deterministic hash, and `src/farmbench/catalog/loader.ts#hashCatalogBundle`
computes it with `canonicalHash`.

## What works

- One path exists: `createRun` (`src/farmbench/engine/facade.ts:190`) takes the
  catalog from `loadCatalogBundle()`, which calls `buildCatalogBundle` once
  (`src/farmbench/catalog/loader.ts:292`); `buildCatalogBundle` is the only
  producer of a `LoadedCatalogBundle`.
- The hash is canonical and complete: `hashCatalogBundle`
  (`src/farmbench/catalog/loader.ts:422-469`) feeds `canonicalHash` every one of the
  32 `CatalogBundle` tables plus `provenance: hashCatalogProvenance()` (line 468).
  A key diff against the `CatalogBundle` interface shows no missing table.
- Registers are part of the hash: `hashCatalogProvenance`
  (`src/farmbench/catalog/loader.ts:336-342`) hashes `SOURCE_REGISTER`,
  `PROVISIONAL_REGISTER` and `REQUIRED_SOURCE_CONSTANT_IDS`, so editing any
  register row changes the bundle hash.
- The cache cannot serve stale data: `catalogFingerprint`
  (`src/farmbench/catalog/loader.ts:170-180`) includes path, mtime, size and a
  SHA-256 of each file, and the cache path re-checks
  `hashCatalogBundle(cache.bundle) === cache.bundle.hash` (line 220).
- Returned bundles are deep-frozen (`freezeCatalogBundle`, line 185), so a tool
  cannot mutate catalog data and poison later loads.
- The run records the hash: `createRun` returns `catalogHash: catalog.hash`
  (`src/farmbench/engine/facade.ts:223`), persisted in run metadata and
  `ResultProvenance.catalogHash` (`src/farmbench/season/attempt.ts:109,381`).

## What is broken or missing for an AI agent

1. **No linkage from the constants in the bundle to the registers.** Bundle
   assembly checks `assertSourceRegister`, `assertSourceRegisterRequired`,
   `assertOperatorEvidenceRegistered` and `aggregateCoverage`
   (`src/farmbench/catalog/loader.ts:358-369`), but all four operate on the
   register and a hand-written required list - never on the loaded tables. A new
   price in `catalog/data/**` is hashed and accepted without any register row.
2. **`PROVISIONAL_REGISTER` is never validated at load.**
   `buildCatalogBundle` does not call `assertProvisionalRegister` or
   `assertProvisionalCoverage` (`src/farmbench/catalog/provisional.ts:940,970`).
   A duplicate id, empty owner/issue, mismatched `sourceId` or missing inventory
   row loads cleanly.
3. **`LoadedCatalogBundle.provenance` is dead.** The interface declares it
   (`src/farmbench/catalog/loader.ts:128-131`) and `buildCatalogBundle` fills it
   (line 416), but no source file reads `catalog.provenance`, `bundle.provenance`
   or `LoadedCatalogBundle['provenance']` (grep over `src/farmbench` and
   `src/_elysia` returns no matches). The only published provenance is inside
   `hash`.
4. **The public catalog command hides provenance.** `farmbench catalog check`
   prints counts plus `catalogHash: bundle.hash`
   (`src/farmbench/cli/commands/catalog.ts:39`); it never prints the register hash
   or the register summary, so an operator cannot tell a table edit from a
   register edit.

## Evidence chain

`farmbench season --seed 1` → `runSeasonCli` → `orchestrateSeason` →
`executeAttempt` → `createRun` → `loadCatalogBundle` → `buildCatalogBundle`
(register asserts at 358-369) → `hashCatalogBundle` (line 468 includes
`hashCatalogProvenance()`) → `FarmRun.catalogHash` → `AttemptManifest.catalogHash`.

## Fixes

- In `buildCatalogBundle` (`src/farmbench/catalog/loader.ts:357`), after the
  source asserts, add `assertProvisionalRegister(PROVISIONAL_REGISTER)` and
  `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowConfidenceSourceIds)`.
- Add a `catalogConstantIds` inventory (see stage 6) and fail assembly when a
  catalog constant id has no register row or explicit exclusion.
- Either consume `bundle.provenance` in run metadata / `catalog check` output or
  remove the field from `LoadedCatalogBundle`.
- Print `provenance: bundle.provenance` beside `catalogHash` in
  `src/farmbench/cli/commands/catalog.ts:39`.
