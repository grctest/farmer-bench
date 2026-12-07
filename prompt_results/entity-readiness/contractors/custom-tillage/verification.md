# Verification - custom tillage

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.till = 2500`, `PEAK_WEEK.till = 5`, `BASE_POOL_CREW_DAYS.till = 30`.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: no-till refusal (298), trafficability (310), `WO-CONTRACTOR-TILL` (1062), `applyFieldOperationCompletion` (1082), single ledger posting (~1085).

## Not Verified

- Runtime dispatch, residue effects and reputation deltas.
- Any economic outcome (no probe).
