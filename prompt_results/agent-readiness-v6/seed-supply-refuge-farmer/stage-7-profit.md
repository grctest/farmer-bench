# Stage 7: Profit — seed-supply-refuge-farmer

## Stage verdict

Not verifiable (source-only).

## Scope

Comparing early, late, short, cancelled and compliant orders through planting completion, harvest, crop sale gates, prepaid/inventory value, cash and NAV.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Cash effects | Prepaid totals, deposits, refunds and planting seed expense post once via `postLedgerEntry` | source-verified |
| Inventory value | Delivered lots are persisted and consumed once on bound work orders | source-verified |
| Planting reach | Shortage refusal names `order_input`; no proposed-order charge without execution | source-verified |
| Sale gates | Harvested lots go through persisted quality/identity gates | source-verified |
| Ledger / NAV | `postLedgerEntry`, `scoreFarmRun`, `computeNav` are posting/valuation authorities | source-verified |
| Persona counterfactual | No seed-security lens published; reference baseline is dated and seed 1 unprofitable | committed-artifact |
| Seed/ruleset/horizon | Intended seed 1, `standard`, 365 days; no run performed | source-verified |

## Positive path (proposed, not run)

An early compliant order avoids planting shortages and produces a positive NAV delta over a late/short order.

## Negative / guard path

A short order is refused at planting without a seed charge. No arm was measured; generic reference profitability does not prove this persona's margin.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#scoreFarmRun#computeNav
- src/farmbench/runner/scenario-library.ts#runLensCounterfactual

## Evidence labels

**source-verified** wiring; **committed-artifact** baseline. No **runtime-probed** claim and no profitability conclusion.
