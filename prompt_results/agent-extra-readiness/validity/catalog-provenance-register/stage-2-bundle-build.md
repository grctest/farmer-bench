# Stage 2 - Bundle build

From a fixed-seed season, is a catalog bundle built with a canonical hash?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `loadCatalogBundle()` -> `buildCatalogBundle()` (`catalog/loader.ts:202`, `:338`). |
| Registration/availability | Exported and re-exported through the public catalog barrel (`public/catalog.ts:72`). |
| Handler | `buildCatalogBundle` validates cross-references and attaches `provenance` and `hash`. |
| Engine mutation | Catalog is frozen (`freezeCatalogBundle`, `loader.ts:322`). |
| Scheduler/Night caller | Every run opens through the catalog loader. |
| Persisted state/invariants | `catalogCache` keyed by fingerprint and re-hashes on read (`loader.ts:209-215`). |
| Observation/alert | Cache miss recomputes; a hash mismatch simply reloads. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/catalog/loader.ts#buildCatalogBundle`, `#hashCatalogBundle`, `#hashCatalogProvenance` |
| Evidence class | source-verified |

## Trace

`buildCatalogBundle` asserts the source register is internally valid, checks required-id
coverage, validates cross references, then sets `provenance: hashCatalogProvenance()` and
`hash: hashCatalogBundle(bundle)` (`loader.ts:339-397`). `hashCatalogBundle` hashes every
catalog section **and** `provenance` (`loader.ts:401-436`), so a register edit changes the
bundle hash. This stage is fully functional.

## Result

Functional.
