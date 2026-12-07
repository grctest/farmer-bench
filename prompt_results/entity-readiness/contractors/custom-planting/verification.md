# Verification - custom planting

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.plant = 3200`, `PEAK_WEEK.plant = 6`, `BASE_POOL_CREW_DAYS.plant = 30`.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: plant/drill enabling map (256-257) and `ENABLING_TOOL_REQUIRED` (264-267), booking return, single ledger posting (~1085).

## Not verified

- Whether `plant_field` validates the returned booking id (PL-N1).
- Runtime dispatch and reputation deltas.
- Any economic outcome (no probe).
