# Stage 8 — Profit, invariants and repeatability (`compost`)

A multi-year persisted record and the invariant/settlement chain are source-live, so technical repeatability is supported; entity-attributable profitability is not verifiable from source alone.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Tick settlement | `runTick` (tick.ts:80) | source-verified | present |
| Ledger/cash | `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:208) | source-verified | present |
| Invariants | `assertStateInvariants` (state/invariants.ts:115) | source-verified | present |
| NAV/scoring | `computeNav` (scoring.ts:757), `scoreFarmRun` (:968) | source-verified | present |
| Cross-year record | `untilYearIndex`/`durationDays` (soil-amendments.ts:202-203) | source-verified | present |
| Profit attribution | no source-only counterfactual; catalog and engine duplicate the price | source-verified | gap (F-01) |

## Complete trace

- **Public tool/action:** `apply_soil_amendment`, then status reads across ticks.
- **Registration/availability:** shared registry chain.
- **Handler:** one posting per distinct clock stamp; idempotent repeats post nothing.
- **Engine mutation:** field record persists with an absolute end ordinal, so it survives tick, phase and year boundaries.
- **Scheduler/Night caller:** Night agronomy consumes the record each day while active.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115) runs at commit; ledger-derived cash keeps balance consistent.
- **Observation/alert:** status and expiry alerts disclose residual effect.
- **Ledger/NAV:** `computeNav`/`scoreFarmRun` consume persisted assets and liabilities.

## Economic result

**Not verifiable.** Cost is `max(1, round(acres × 4200))` plus any stacking penalty, charged against an unverified counterfactual yield/water/N gain. No fixed-seed dispatcher run was executed, so neither technical success nor profitability is claimed.

## Related findings

F-01 (price authority duplication), F-05 (N window drift).

## Resolved / now-fixed

Cross-year persistence is confirmed. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Evidence class note

All claims **source-verified**; economics **not verifiable** at source-only depth.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-01`. No runtime provider or full suite was run.
