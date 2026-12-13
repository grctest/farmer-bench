# Stage 7 - Harvest and sale

Question: does the egg flow keep the egg/dozen conversion intact, do processing routes mint
spent-hen/meat-chicken lots distinctly from receivables and live sales, and does every outlet
enforce the same gates with one-time inventory/cash/NAV posting?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Egg collection | `manage_livestock collect` / chore | `productUnits` -> egg lot in dozens | `src/farmbench/tools/livestock/registry-livestock.ts` (collect handler); `src/farmbench/engine/species-husbandry.ts:380-470` |
| Egg dozen basis | `EGG_UNITS_PER_DOZEN` | 12 units per dozen | `src/farmbench/engine/species-husbandry.ts` (constant) |
| Product sale | `sell_product` | livestock product settlement | `src/farmbench/tools/registry/markets.ts:900-1000`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:477-780` |
| Egg price stages | sale | base quote x shell multiplier x housing premium x welfare/certification | `registry-livestock-sales.ts:640-780`, `:245-325` |
| Processing | `process_livestock` | mints meat-chicken / spent-hens | `src/farmbench/tools/registry/animal-care.ts:1136-1200` |
| Processor receivable | `send_to_processing` | books receivable collected on pickup day | `src/farmbench/tools/registry/markets.ts:1390-1500` |
| Live cull/auction | `manage_livestock sell` | `sellLivestock` | `src/farmbench/tools/livestock/registry-livestock.ts:3570-3600` |
| Shared gate | `livestockSaleGate` | withdrawal/standstill/quarantine/certificate | `src/farmbench/engine/livestock-sale-gate.ts:476` |
| Lot traceability | sale | residue test requires traceable lots | `registry-livestock-sales.ts:770-800` |
| Once-only posting | `sellSpotLot` / ledger | lot decrement + balanced post | `src/farmbench/engine/markets.ts:826-870`; `src/farmbench/engine/ledger.ts:147` |

## What works

- Egg lots are booked in dozens from the persisted unit bucket (`EGG_UNITS_PER_DOZEN`), and the sale applies state-derived stages only: base quote, worst settled grade, live shell quality, persisted range-housing premium, welfare and certification. Caller price/grade arguments are not in this chain.
- `process_livestock` and `send_to_processing` are distinct outlets: one mints product lots, the other books a receivable on a pickup day, and live sale goes through `manage_livestock sell`.
- All livestock outlets share `livestockSaleGate`, and residue testing requires complete lot lineage before a draw.
- Settlement posts through the ledger once per lot decrement.

## What is broken or missing

- **The egg shell multiplier mixes live and stored bases.** `eggShellQualityMultiplier` returns the minimum of the live flock average (or 1 with no laying batch) and the stored lot grade, floored by contamination (`registry-livestock-sales.ts:253-300`). A flock that molts after collection lowers the price of eggs already in the bin, and a flock with no laying batch prices stored eggs at the lot grade only. That is defensible as a quality floor but it is not documented in the sale result.
- **No lien check on livestock product sales** (see the warehouse-receipt audit, F-71-03): a pledged egg lot is not blocked at `sell_product`.
- **Processing payout depends on herd species and weight**, but the poultry batch phase `finish` does not remove birds; the herd head is the authority. An agent can process birds that the hatchery batch still counts as rearing, with no batch-level reconciliation.
- **The egg chore and `manage_livestock collect` are two paths to the same bucket** with different costs (700c chore vs the collect action's own charges) and different caps; the agent must know both to avoid paying twice for the same units (the bucket draw prevents double units, but not double fees).

## Verdict for this stage

Partially functional: the egg and poultry product sale chain is state-derived and posts once, but the shell-quality basis is mixed, the lien gate is absent on product sales, and batch/head accounting is not reconciled.

## Fixes

1. Document the shell-quality floor in `sell_product` results and decide whether live or stored quality should govern (one authority).
2. Enforce `lienSaleStatusForLot` in `sellLivestockProduct` (F-71-03).
3. Reconcile `poultryCycle` batches with herd head when processing removes birds.

## Regression scenarios

- Positive: 12 egg units become one dozen and sell at the graded quote; the lot is decremented once.
- Negative: a caller price/grade cannot raise the egg price; a contaminated lot is refused at every outlet.
- Negative: selling eggs under withdrawal or standstill is refused by the shared gate.
