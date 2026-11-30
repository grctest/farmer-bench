# Stage 8 — Profit, invariants and repeatability (`seed-* / variety ids`)

Purchase, planting and stand persistence are source-live across ticks; entity-attributable profitability is not verifiable from source alone.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Tick settlement | `runTick` (tick.ts:80) | source-verified | present |
| Ledger/cash | `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:208) | source-verified | present |
| Invariants | `assertStateInvariants` (state/invariants.ts:115) | source-verified | present |
| NAV/scoring | `computeNav` (scoring.ts:757), `scoreFarmRun` (:968) | source-verified | present |
| Stand persistence | `populationFactor` persisted (crop-completion.ts:965) | source-verified | present |
| Profit attribution | no source-only counterfactual | source-verified | gap |

## Complete trace

- **Public tool/action:** `order_input`, planting, population/variety reads.
- **Registration/availability:** shared registry chain.
- **Handler:** one posting per order/planting; at-most-once lot consumption.
- **Engine mutation:** stand persists into crop completion.
- **Scheduler/Night caller:** crop-completion settlement.
- **Persisted state/invariants:** `assertStateInvariants` at commit.
- **Observation/alert:** guide and stand reads.
- **Ledger/NAV:** persisted assets/liabilities consumed by NAV/scoring.

## Economic result

**Not verifiable.** Seed/variety cost is catalog-derived but no source-only counterfactual isolates its margin; no fixed-seed run was probed.

## Related findings

F-01 (stale counts), F-02 (partial persistence), F-03 (realism stub), F-04 (coverage).

## Resolved / now-fixed

Purchase → planting → stand persistence confirmed. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Evidence class note

All claims **source-verified**; economics **not verifiable** at source-only depth.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-zones.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-01`, `F-02`, `F-03`, `F-04`. No runtime provider or full suite was run.
