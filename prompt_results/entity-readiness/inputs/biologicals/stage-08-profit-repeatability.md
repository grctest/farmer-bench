# Stage 8 — Profit, invariants and repeatability (`mycorrhizal_inoculant / seed_treatment`)

Bounded stacking and the settlement/invariant chain are source-live; entity-attributable profitability is not verifiable from source alone.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Tick settlement | `runTick` (tick.ts:80) | source-verified | present |
| Ledger/cash | `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:208) | source-verified | present |
| Invariants | `assertStateInvariants` (state/invariants.ts:115) | source-verified | present |
| NAV/scoring | `computeNav` (scoring.ts:757), `scoreFarmRun` (:968) | source-verified | present |
| Bounded stacking | 6 records/field, 1.2 uptake cap (:68-71) | source-verified | present |
| Profit attribution | no source-only counterfactual | source-verified | gap (F-01) |

## Complete trace

- **Public tool/action:** `apply_soil_amendment`, treated-seed planting, status reads.
- **Registration/availability:** shared registry chain.
- **Handler:** one posting per clock stamp; prepaid path posts nothing.
- **Engine mutation:** records persist with absolute end ordinals (120/60 days).
- **Scheduler/Night caller:** agronomy consumes active factors.
- **Persisted state/invariants:** `assertStateInvariants` at commit; ledger-derived cash.
- **Observation/alert:** status and expiry alerts.
- **Ledger/NAV:** persisted assets/liabilities consumed by NAV/scoring.

## Economic result

**Not verifiable.** Cost is `max(1, round(acres × price))` plus any penalty, charged against an unverified counterfactual gain; no fixed-seed run was probed.

## Related findings

F-01 (price authority duplication), F-05 (N-helper drift, latent).

## Resolved / now-fixed

Bounded stacking and treated-seed prepaid persistence confirmed. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Evidence class note

All claims **source-verified**; economics **not verifiable** at source-only depth.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-01`. No runtime provider or full suite was run.
