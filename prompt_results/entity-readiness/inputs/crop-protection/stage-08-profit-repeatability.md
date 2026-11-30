# Stage 8 — Profit, invariants and repeatability (`crop protection SKUs`)

Spray work orders, resistance and residues persist across ticks and repeat seasons; entity-attributable profitability is not verifiable from source alone.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Tick settlement | `runTick` (tick.ts:80) | source-verified | present |
| Ledger/cash | `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:208) | source-verified | present |
| Invariants | `assertStateInvariants` (state/invariants.ts:115) | source-verified | present |
| NAV/scoring | `computeNav` (scoring.ts:757), `scoreFarmRun` (:968) | source-verified | present |
| Resistance/residue persistence | work-order settlement + sprayer hygiene record | source-verified | present |
| Profit attribution | no source-only counterfactual | source-verified | gap (F-03) |

## Complete trace

- **Public tool/action:** `order_input`, `spray_field`, scouting/status reads.
- **Registration/availability:** shared registry chain.
- **Handler:** one posting per purchase; spray consumes inventory once at settlement.
- **Engine mutation:** resistance/stamps persist across ticks.
- **Scheduler/Night caller:** work-order settlement and Night agronomy/pests.
- **Persisted state/invariants:** `assertStateInvariants` at commit.
- **Observation/alert:** scouting discloses accumulated resistance.
- **Ledger/NAV:** persisted assets/liabilities consumed by NAV/scoring.

## Economic result

**Not verifiable.** No source-only method isolates spray-SKU margin; the published reference is whole-farm and was not runtime-probed.

## Related findings

F-03 (economics not attributable).

## Resolved / now-fixed

Residues and resistance confirmed to survive settlement. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Evidence class note

All claims **source-verified**; economics **not verifiable** at source-only depth.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `LABEL_RATE_EXCEEDED`. Open finding(s) carried here: `F-03`. No runtime provider or full suite was run.
