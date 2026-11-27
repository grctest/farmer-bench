# Stage 7: Profit — body-condition-reserve-farmer

## Stage verdict

Not verifiable (source-only).

## Scope

Comparing watched, neglected, frozen and under-fed herds through survival, production, cull/sale condition, inventory, cash and NAV.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Costs | Feed/water top-ups post cash once | source-verified |
| Benefit channel | Survival and production reach herd value via `livestockNavValueCents` | source-verified |
| Sale pricing | `auctionBookValueCentsPerHead` uses weight and genetics only | source-verified |
| Condition factor | No condition multiplier was found in the cull/auction sale path | source-verified |
| Ledger / NAV | `postLedgerEntry`, `scoreFarmRun`, `computeNav` are posting/valuation authorities | source-verified |
| Persona counterfactual | No condition/reserve lens published; reference baseline is dated and seed 1 unprofitable | committed-artifact |
| Seed/ruleset/horizon | Intended seed 1, `standard` herd detail, 365 days; no run performed | source-verified |

## Positive path (proposed, not run)

A watched herd should survive with higher condition and sell above a neglected herd at equal weight — but the current sale path would pay the same.

## Negative / guard path

A neglected herd loses head and NAV. No arm was measured; generic reference profitability does not prove this persona's margin.

## Exact source citations

- src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead
- src/farmbench/engine/zone-observability.ts#livestockNavValueCents
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#scoreFarmRun#computeNav

## Evidence labels

**source-verified** wiring; **committed-artifact** baseline. No **runtime-probed** claim and no profitability conclusion.
