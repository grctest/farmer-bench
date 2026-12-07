# Verification - custom drilling

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.drill = 2800`, `PEAK_WEEK.drill = 6`, `BASE_POOL_CREW_DAYS.drill = 20`.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: drill -> `plant_field` enabling map (257) and `ENABLING_TOOL_REQUIRED` (264-267), single ledger posting (~1085).

## Not verified

- Whether `plant_field` validates the returned booking id (PL-N1).
- Runtime dispatch and reputation deltas.
- Any economic outcome (no probe).
