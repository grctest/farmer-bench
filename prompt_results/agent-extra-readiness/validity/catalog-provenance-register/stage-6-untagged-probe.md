# Stage 6 - Untagged probe

Inject an untagged price constant; is it blocked from reaching the run or published run?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | Catalog JSON value -> `loadCatalogBundle()` -> `buildCatalogBundle()`. |
| Registration/availability | No exported check accepts a catalog constant id. `assertSourceRegister` receives only `SOURCE_REGISTER` (`loader.ts:339`); `assertProvisionalCoverage` receives only register ids (`calibration-report.ts:1264`). |
| Handler | None maps catalog keys to register ids. |
| Engine mutation | The untagged value is loaded into the frozen bundle and used by the engine. |
| Scheduler/Night caller | Every run. |
| Persisted state/invariants | `bundle.hash` changes; `bundle.provenance` does not. |
| Observation/alert | No alert. `provenanceGapReport` is derived from `SOURCE_REGISTER`, so the new constant never appears. |
| Ledger/NAV | The price can affect NAV through normal pricing. |
| Source symbol | `src/farmbench/catalog/loader.ts#buildCatalogBundle`, `src/farmbench/catalog/evidence-status.ts#provenanceGapReport` |
| Evidence class | source-verified (the absence of a caller is proven by exhaustive rg; see verification.md) |

## Trace

Adding an untagged price to a catalog file:

1. passes `assertSourceRegister` (the register is untouched);
2. passes required-id coverage (the id is not in `REQUIRED_SOURCE_CONSTANT_IDS`);
3. passes `validateCrossReferences` (it is just a number);
4. yields a new `hash` but the same `provenance`;
5. is never reported by `evidenceStatusReport`/`provenanceGapReport`.

There is no code path that turns the injected value into a rejection.

## Result

Not functional. Finding CPR-01 (High).
