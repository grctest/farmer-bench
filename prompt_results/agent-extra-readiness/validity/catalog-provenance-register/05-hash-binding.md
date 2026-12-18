# Stage 5 - Hash binding

**Stage question:** does the catalog bundle hash actually bind the tagged constants
used by the run?

## Stage contract

`lat.md/provenance-integrity.md` (§Canonical hashing) says canonical JSON plus
SHA-256 gives stable identity, and `lat.md/catalog.md` says catalog edits are
visible in run provenance and comparability checks.

## What works

- The register contents are inside the bundle hash.
  `hashCatalogBundle` (`src/farmbench/catalog/loader.ts:422-469`) hashes all 32
  tables **and** `provenance: hashCatalogProvenance()` at line 468.
  `hashCatalogProvenance` (336-342) covers `SOURCE_REGISTER`,
  `PROVISIONAL_REGISTER` and `REQUIRED_SOURCE_CONSTANT_IDS`.
- The bundle hash travels to the run: `createRun` → `catalogHash: catalog.hash`
  (`src/farmbench/engine/facade.ts:223`) → persisted run metadata →
  `ResultProvenance.catalogHash` (`src/farmbench/season/attempt.ts:109,381`).
- Replay refuses a catalog switch: `restoreRun`
  (`src/farmbench/engine/facade.ts:260-266`) throws
  `run snapshot catalog hash does not match loaded catalog` when the stored hash
  differs.
- Canonical hashing is order-independent for object keys
  (`src/farmbench/core/canonical.ts#canonicalHash`) and the register rows are
  hashed whole, so any row edit changes the digest.

## What is broken or missing for an AI agent

1. **The hash binds the registers, not the constants they claim to tag.** The
   register is a list of strings. Nothing in the hash input maps a register row to
   the actual engine/catalog value it describes, so:
   - editing a live constant (e.g. `src/farmbench/engine/markets.ts:165
     EXCHANGE_FEE_BPS`) does not change the register hash or the bundle hash at
     all - engine code is not catalog data;
   - editing a catalog JSON value changes the bundle hash but leaves the register
     (and its coverage) untouched;
   - renaming a register `constantId` changes the hash while the constant it used
     to describe keeps running.
   A matching hash therefore proves "this register text and these tables", not
   "these constants are tagged".
2. **One digest conflates two identities.** `bundle.hash` mixes tables and
   register. A run card cannot say whether `catalogHash` changed because data
   changed or because a citation string changed. `LoadedCatalogBundle.provenance`
   exists for the split but is never read (stage 2).
3. **The register hash is recomputed twice per build** - once at
   `src/farmbench/catalog/loader.ts:416` for the `provenance` field and once inside
   `hashCatalogBundle` at line 468 - which is harmless today but means the two
   published values can only diverge if the register ever becomes dynamic.
4. **No published reference hash.** `release-manifest.json` says
   `"catalogs": "see farmbench catalog check"`; no committed artifact pins the
   official catalog hash for a release, so a run's `catalogHash` has nothing to be
   checked against.

## Evidence chain

`hashCatalogBundle` (`src/farmbench/catalog/loader.ts:422`) →
`hashCatalogProvenance` (line 468 → 336) → `canonicalHash` →
`FarmRun.catalogHash` (`src/farmbench/engine/facade.ts:223`) →
`AttemptManifest`/`ResultProvenance.catalogHash`
(`src/farmbench/season/attempt.ts:109,381`).

## Fixes

- Include the constant inventory (stage 3) in `hashCatalogProvenance`, so the
  hash covers the register-to-constant bindings, not just register text.
- Publish `bundle.provenance` separately as `catalogProvenanceHash` in run
  metadata and `ResultProvenance`, keeping `catalogHash` as the table hash (or
  keep the combined hash and add the split field additively).
- Pin the released catalog hash in `release-manifest.json` and verify it in
  `scripts/release-check.ts` and in the publication gate.
