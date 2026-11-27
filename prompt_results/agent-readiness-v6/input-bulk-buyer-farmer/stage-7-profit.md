# Stage 7: Profit — input-bulk-buyer-farmer

## Stage verdict

Not verifiable (source-only).

## Scope

Comparing bulk, just-in-time, shocked and overbought strategies through input consumption, work completion, crop sale gates, cash, inventory and NAV.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Costs | Prepaid totals, delivery fees and bulk discounts post once | source-verified |
| Benefit channel | Inputs/fuel are consumed by real field work and priced into yield | source-verified |
| Work completion | `capacityResourcesForState` and scheduler consume fuel/inputs | source-verified |
| Sale gates | Harvested lots pass persisted quality gates | source-verified |
| Ledger / NAV | `postLedgerEntry`, `computeDetailedNav`, `scoreFarmRun` are posting/valuation authorities | source-verified |
| Missing economics | No shocks, no energy coupling, no carrying cost, two suppliers without tiers | source-verified |
| Persona counterfactual | No bulk-vs-just-in-time lens published; reference baseline is dated and seed 1 unprofitable | committed-artifact |
| Seed/ruleset/horizon | Intended seed 1, `standard`, 365 days; no run performed | source-verified |

## Positive path (proposed, not run)

A paired bulk-vs-just-in-time lens on a shocked, profitable seed would show the timing edge; none exists.

## Negative / guard path

An overbought arm should show non-positive delta once carrying costs exist. No arm was measured.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#computeDetailedNav#scoreFarmRun
- src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual

## Evidence labels

**source-verified** wiring; **committed-artifact** baseline. No **runtime-probed** claim and no profitability conclusion.
