# 02 — Bundle build

## Scope

From a seed-1 season, is a catalog bundle built with a canonical hash, and does `createRun` bind that hash?

## Source trace

- `src/farmbench/catalog/loader.ts#loadCatalogBundle` builds and freezes a `LoadedCatalogBundle`.
- `src/farmbench/catalog/loader.ts#buildCatalogBundle` runs cross-catalog and register validation, then sets `provenance = hashCatalogProvenance()` and `hash: hashCatalogBundle(bundle)`.
- `src/farmbench/engine/facade.ts#createRun` sets `catalogHash: catalog.hash` on the run.
- `src/farmbench/runner/dispatcher.ts#assertCatalogHashMatches` refuses a session whose recorded catalog hash differs from the loaded catalog.
- `src/farmbench/engine/facade.ts#restoreRun` refuses a snapshot whose `catalogHash` differs.

## Seed-1 result

`bun src/farmbench/cli.ts catalog check` and `probe-02-bundle-and-registers.seed1.out` report:

- `catalogHash`: `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`
- `catalogProvenance`: `7b4dd9e89c439b16160d70c412924f450d52846043064c4557f52613ff11ed73`
- `hashCatalogBundle(bundle)` recomputes to the same `052868…`.
- `createRun({seed:'1'})` records the same `catalogHash`.
- The bundle is frozen (`Object.isFrozen(bundle) === true`).
- Counts: 17 crops, 73 products, 36 machines, 9 market channels, 6 parcels, 103 provisional rows, 97 source rows, 3 inventory rows.

## What works

The bundle is hashed deterministically (key-order independent through `canonicalHash`) and the hash is bound into the run, session and restore checks. A changed catalog changes the bundle hash (`probe-03-hash-binding.seed1.out`: market `price_premium_pct` edit changes `052868…` to `374839…`).

## What is broken or missing

- The bundle's `hash` is `hashCatalogBundle`, which hashes only the catalog tables. It does **not** cover `SOURCE_REGISTER` or `PROVISIONAL_REGISTER` (see [05-hash-binding.md](05-hash-binding.md)).
- A bundle can be built from a register whose provisional value disagrees with the live engine constant; the build still succeeds (`probe-03-hash-binding.seed1.out`). There is no assertion tying provisional engine values to the exported constants.

## Fix

- Include the provenance projection in the run-bound hash (or bind `catalogProvenanceHash` into `ResultProvenance` / `AttemptRunConfigIdentity`; see findings F2).
- Add a load check comparing provisional numeric values for engine-backed constants to the imported exported constants (e.g. `EXCHANGE_FEE_BPS`, `AUCTION_COMMISSION_RATE`, `MALTING_PREMIUM_CENTS_PER_BU`), or derive the register value from the constant.

## Evidence

- `probes/probe-02-bundle-and-registers.seed1.ts` / `.out`.
- `probes/probe-03-hash-binding.seed1.ts` / `.out`.
- `src/farmbench/catalog/loader.ts#buildCatalogBundle`, `#hashCatalogBundle`.
