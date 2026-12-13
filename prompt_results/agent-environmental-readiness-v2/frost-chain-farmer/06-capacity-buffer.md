# Stage 6 - Capacity and buffer

Question: are protection capacity limits and any structural frost buffer real, bounded and effective?

## Protection capacity

- `water-operations.ts#MAX_FROST_ARMS_PER_NIGHT` = 4: at most four unresolved arms per target night, per-field duplicates refused, each costing 18,000 cents.
- Trough heaters are capped at 16, heated-trough ids deduplicated, and stock-water checks are capped at 24.
- `state/invariants-extra.ts#assertWaterOpsState` requires `frostArms.length <= 24`, valid days, and unique ids; it is called from the invariant hub (`state/invariants.ts`), which runs at every Night close in production.

## FC-06 - arms are never pruned, so the invariant cap is reachable

`advanceWaterOpsNight` marks arms `resolved: true` but never removes them, and no other writer slices `frostArms`. With four arms a night, a frost-heavy season reaches 25 retained arms after seven protected nights; the next Night close then throws `TypeError('water operations collections exceed their caps')` from the invariant hub. This is a hard run failure, not just a replay/archive problem, because the full hub runs at Night. It also means the paid protection capacity silently becomes a season-ending trap for exactly the frost-chain persona that uses it most.

Fix: prune resolved arms at Night (keep unresolved arms plus the current year, slice to the cap), or raise the cap with a documented retention policy.

## Structural buffer

`protected-cultivation.ts#frostBufferC` returns a closed table value: greenhouse 4 C, high tunnel 2.5 C, nursery 1.5 C, cold frame 1 C, 0 on open ground. `FROST_BUFFER_C` is a literal table, so it is bounded and cannot be caller-supplied.

The buffer is real and applied in:
- planting (`frostAdjustedForecastMinC`),
- harvest (both main harvest call sites pass `frostBufferC(field)`),
- the agronomy kill path (`protectedBufferC`).

It is not applied:
- in the frost arm eligibility/outcome (which uses regional weather and no buffer),
- in the dead `frostHarvestGateForField` path (no caller),
- to perennial-block harvest (no gate at all).

The buffer is a flat per-kind offset; it does not scale with structure condition or heating, and a failed/absent structure still yields 0.

## Stage verdict

Capacity: bounded per night but unbounded across the season (crash risk). Buffer: real, capped and effective on the paths that pass it, missing on others.
