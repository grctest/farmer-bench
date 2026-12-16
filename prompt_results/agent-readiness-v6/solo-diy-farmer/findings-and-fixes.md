# Findings and fixes - solo DIY farmer

Prior-audit notes are historical leads; each item was re-checked against current source.

## SOLO-01 - No fixed-seed no-hire margin (High)

- **Evidence class:** committed-artifact (absence), historical lead confirmed.
- **Where:** no solo/no-hire economic baseline; `docs/reference/scripted-year-baseline.json` is a mixed driver and unprofitable on seeds 1-3.
- **Fix:** add a no-hire lifecycle driver (owner-only) with committed paired evidence and a `provisional-interim` band.
- **Positive regression:** owner-only 365-day attempt reaches terminal state with invariants holding.
- **Negative regression:** no-op golden hash unchanged; band check raises on a non-finite opening NAV.

## SOLO-02 - Cancellation never books sunk cost (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scheduler/carry-over.ts:627` declares `sunkCostPerAcre` and `:649` books `Math.round(order.acres * (context.sunkCostPerAcre ?? 0))`; a repo-wide grep finds no caller supplying the field, so the booking is always zero.
- **Fix:** populate `sunkCostPerAcre` from the order's priced cost per acre in the Night cancel path (or delete the dead branch and state that cancellation is free).
- **Positive regression:** a paused order with 10 acres at a known per-acre cost cancels on day 21 and posts that sunk cost once.
- **Negative regression:** a cancelled proposal with no charge posts nothing; re-running the Night is idempotent.

## SOLO-03 - Owner-hour enforcement is split across three gates (Low/Medium)

- **Evidence class:** source-verified (two call sites), not re-probed (direct spends).
- **Where:** `src/farmbench/tools/registry-work-order-activation.ts:300-313` rejects activation above `OWNER_OPERATOR_BANDS.maxHoursPerDay` (12 h, `src/farmbench/engine/labor.ts:514`); `src/farmbench/engine/scheduler/index.ts:1990-1998` allows the Night overtime band `cap x 1.5` = 18 h; other owner-hour spends (care, chores, direct actions) do not consult either.
- **Why:** the same owner can be refused in one path and admitted in another, and the "hard cap" is not one authority.
- **Fix:** export one `ownerHourGate(state, additionalHours)` from `scheduler/capacity.ts` and call it from activation, Night dispatch and direct-hour consumers; keep the overtime band as an explicit parameter.
- **Positive regression:** at 12.5 used hours, activation returns `OWNER_HOURS_EXCEEDED` unless the phase is Night and the band allows it.
- **Negative regression:** at 5 used hours every path proceeds and the no-op run hash is unchanged.

## Not confirmed / not re-reported

- SOLO-03 stale-paused suppression and enabling-tool validation (previous items) were not found open.
- `capacityResourcesForState` (343), `ownerHoursForState` (549), `schedulableCrewSlots` (759), `autoResumeDecision` (640) and `applyResumeCancel` (756) all exist at their current owners.
