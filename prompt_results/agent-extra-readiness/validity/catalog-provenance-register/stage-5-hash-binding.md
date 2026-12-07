# Stage 5 - Hash binding

Does the catalog bundle hash actually bind the tagged constants used by the run?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `hashCatalogProvenance()` (`loader.ts:329`), `hashCatalogBundle()` (`loader.ts:401`). |
| Registration/availability | `hashCatalogProvenance` is called by `buildCatalogBundle` (`loader.ts:395`), by `hashCatalogBundle` (`loader.ts:435`) and by `buildSeasonReport` (`reports.ts:198`). |
| Handler | `canonicalHash` over `{ sourceRegister, provisionalRegister, requiredSourceConstantIds }`. |
| Engine mutation | None. |
| Scheduler/Night caller | Season report build. |
| Persisted state/invariants | `SeasonReport.catalogProvenance` is persisted and re-compared before write (`reports.ts:331`). |
| Observation/alert | `writeSeasonReport` throws on drift. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/catalog/loader.ts#hashCatalogProvenance`, `src/farmbench/season/reports.ts#writeSeasonReport` |
| Evidence class | source-verified |

## Trace

The hash binds the *entire register arrays*, not the constants a run actually consumes.
Consequences:

- **False negative:** adding a used-but-untagged constant changes nothing in the register,
  so `provenance` is unchanged and the season-report drift check passes.
- **False positive:** editing any register row (even an unused one) changes `provenance`
  and makes every previously written season report fail the equality check at
  `reports.ts:331`.

`hashCatalogBundle` does include catalog contents, so `bundle.hash` changes for the
false-negative case, but no release or publish path compares `bundle.hash` to the register.

## Result

Partially functional. Finding CPR-03 (Medium).
