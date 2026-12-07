# Verification - custom hauling

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.hauling = 700`, `PEAK_WEEK.hauling = 31`, `BASE_POOL_CREW_DAYS.hauling = 60`, 3-week spread, 25% cancellation.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: `RECORDED_ONLY_CONTRACTOR_SERVICES` (line 618), `effectKind: 'recorded_only'` (641), `nextEnablingTool: 'haul_load'` (684), contractor haul branch (785), single ledger posting (~1085).
- `haul_load` is the real elevator path (requires a same-day `schedule_delivery`, settles realized market price per `lat.md/tool-plumbing.md`).

## Not verified

- Runtime dispatch and reputation deltas.
- Any economic outcome (no probe).
