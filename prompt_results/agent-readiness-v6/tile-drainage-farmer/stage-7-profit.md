# Stage 7: Profit — tile-drainage-farmer

## Stage verdict

Not verifiable (source-only).

## Scope

Comparing tiled, neglected, blocked-outlet and repaired fields through workable days, yield, crop sale gates, maintenance/repair cash, capital value and NAV.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Capital cost | `installTile` posts catalog-derived cost to `structures` | source-verified |
| Ongoing cost | `drainageNightEffects` computes annual maintenance and condition decay with a live Night caller | source-verified |
| Repair cost | `tileBlowoutRepairCostCents` derived from drainage state | source-verified |
| Benefit channel | Trafficability, yield and sediment effects reach settlement | source-verified |
| Ledger / NAV | `postLedgerEntry`, `computeDetailedNav`, `scoreFarmRun` are posting/valuation authorities | source-verified |
| Persona counterfactual | No tiled-vs-neglected lens published; reference baseline is dated and seed 1 is unprofitable | committed-artifact |
| Seed/ruleset/horizon | Intended seed 1, `standard`, 365 days; no run performed | source-verified |

## Positive path (proposed, not run)

A paired tiled-vs-control run would show positive workable-days and NAV delta on a profitable seed.

## Negative / guard path

A blocked-outlet arm should show non-positive delta. Neither arm was run; generic reference profitability does not prove this persona's margin.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#computeDetailedNav#scoreFarmRun
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual

## Evidence labels

**source-verified** wiring; **committed-artifact** baseline. No **runtime-probed** claim and no profitability conclusion.
