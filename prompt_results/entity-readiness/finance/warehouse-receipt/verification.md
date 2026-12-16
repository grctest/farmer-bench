# Verification and limits — warehouse receipt

## Checked

- `src/farmbench/engine/lender.ts` (`WAREHOUSE_RECEIPT_PREFIX`, `warehouseReceiptKey`, `hasWarehouseReceipt`, `recordWarehouseReceipt`, `eligibleCollateralFromState`, `collateralAdvanceCents`, `borrowingBaseFromState`, pledge/payoff/release, `lienSaleGuard`, `lienSaleStatusForLot`), `src/farmbench/tools/registry/finance-credit.ts` (receipt, pledge, payoff, release), `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/engine/scoring.ts#computeNav`.
- Greps: `pledgedSaleAllowed(`, `lienSaleGuard(` (17 non-test call sites outside the definition), receipt-key writers/readers.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes WR-01..WR-04 (cross-checked) |

## Confidence

High on WR-A (existence-only check); high on WR-B (grep shows no receipt readout); medium on WR-C (legacy keys are not present in a fresh run).
