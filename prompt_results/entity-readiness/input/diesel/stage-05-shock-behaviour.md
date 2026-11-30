# Stage 5 — Shock behaviour (`diesel`)

Shock pricing is recomputed per quote from active shock records only; expired shocks stop taxing later quotes, and rationing caps derive from active records.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Active filter | `activeSupplyShocks` (supply-shocks.ts:85-93) excludes expired | source-verified | present |
| Expiry writer | `expireSupplyShocks` (:96-105) marks records expired | source-verified | present |
| Price multiplier | `supplyShockPriceMultiplier` (:109-128), floored at 1, active-only | source-verified | present |
| Rationing cap | `supplyShockRationingPct` (:131-141), active-only | source-verified | present |
| Quote path | `dieselQuoteCentsPerL` (machinery.ts:1152-1169) calls `activeSupplyShocks` then multiplier | source-verified | present |

## Complete trace

- **Public tool/action:** refuel/delivery quote and fuel-status read.
- **Registration/availability:** shared registry chain.
- **Handler:** quote recomputed at each call from current clock and shock records.
- **Engine mutation:** shock expiry advances with Night tick; no cached tier persists.
- **Scheduler/Night caller:** supply-shock Night system revalidates purchases/contracts (:366-430).
- **Persisted state/invariants:** shock status survives ticks; `assertStateInvariants` at commit.
- **Observation/alert:** active rationing shock named in notices (`activeRationingShock` :147).
- **Ledger/NAV:** expense reflects current quote; `computeNav` (scoring.ts:757).

## Related findings

None on this stage.

## Resolved / now-fixed

Shock expiry confirmed; no stale bulk tier carried into later quotes.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `fuel-pricing.ts`, `machinery-system.ts`, `machinery.ts`, `scoring.ts`, `supply-shocks.ts`, `machinery-logistics.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
