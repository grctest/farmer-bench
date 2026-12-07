# Verification - custom baling

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.baling = 1400`, `PEAK_WEEK.baling = 24`, `BASE_POOL_CREW_DAYS.baling = 30`, 3-week spread, 25% cancellation.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: recorded-only set (618), `baling: 'bale_straw'` enabling tool (778), `nextEnablingTool` exposure (684), single ledger posting (~1085).
- The forage/baling quality systems are separate from the hire (shared with the hay/forage audit).

## Not verified

- Runtime dispatch and reputation deltas.
- Any economic outcome (no probe).
