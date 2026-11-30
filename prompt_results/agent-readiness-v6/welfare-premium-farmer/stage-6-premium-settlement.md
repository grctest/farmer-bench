# Stage 6 — Premium settlement — welfare-premium farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Settlement | Evidence class |
|---|---|---|---|---|
| `sell_product` → `sellLivestockProduct`, `process_livestock`, `cull_livestock`, `manage_livestock sell`, auction, `send_to_processing`, processor delivery | `tools/livestock/registry-livestock-sales.ts`, `tools/registry/markets.ts`, `tools/livestock/registry-livestock.ts` | `engine/livestock-sale-gate.ts#livestockSaleGate:290`, `engine/livestock-processing.ts#processorPickupFromSale:276` | welfare price multiplier versus processor welfare floor; cash vs receivable timing; inventory/head removal; `farmMeetsWelfareStandard` does not gate every outlet | source-verified |

## Complete trace

All outlets enforce `livestockSaleGate` parity and settle through `settledLotPriceCents`; caller price/grade labels cannot improve settlement. The only gap is WP-03: the processor pickup floor duplicates the canonical constant instead of importing it.

## Findings touching this stage

- **WP-03 (Low) — duplicated `PROCESSOR_WELFARE_MINIMUM` floor constant.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — WP-03 remains open in current source. Current relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
