# Stage 2 - Bundle build

Question: from a `--seed 1` season, is a catalog bundle built with a canonical hash?

## What works

`loadCatalogBundle` (`src/farmbench/catalog/loader.ts:204`) reads the catalogs, calls `buildCatalogBundle` (`loader.ts:287`) and caches by fingerprint. `buildCatalogBundle` (`loader.ts:357`) returns `LoadedCatalogBundle` with `provenance: hashCatalogProvenance()` and `hash: hashCatalogBundle(bundle)` (`loader.ts:415-416`). `hashCatalogProvenance` (`loader.ts:331-337`) canonical-hashes `{sourceRegister, provisionalRegister, requiredSourceConstantIds}`; `hashCatalogBundle` (`loader.ts:421`) includes the full bundle contents *and* the provenance digest. `canonicalHash` (`src/farmbench/core/canonical.ts`) sorts keys by code unit and rejects unstable values, so the digest is order-independent.

The live chain is real, not advisory: `createRun`/`restoreRun` load the bundle (`src/farmbench/engine/facade.ts:147`, `:261`), bind `catalogHash: catalog.hash` into run config (`facade.ts:223`, `:283`), and `restoreRun` refuses a snapshot whose recorded hash differs from the loaded catalog (`facade.ts:262-265`). Season orchestration loads the same bundle (`src/farmbench/season/orchestration.ts:238`).

Seed does not enter the catalog hash: bundle content and registers are seed-independent, so `--seed 1` and any other seed share one catalog hash. That is correct for provenance but means the hash says nothing about the seed-specific run inputs.

## What is broken

Nothing at this stage. The canonical hash exists and is bound to the run. Its weakness is coverage of *what* it hashes, handled in stages 5-7: it binds the registers, not every catalog constant to a register row.

Runtime: not re-probed; `--seed 1` build was not executed under the batch rules.
