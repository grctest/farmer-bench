# Findings and fixes - deferred payment fee

Severity: Critical / High / Medium / Low, defect class labelled. No runtime probe was executed; probe convention `--seed 1`.

## High

### F72-1 - The deferred-payment storage fee is never charged [advisory-only helper]
- `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents` (`:109-122`) has zero callers in `src/farmbench`; `CONTRACT_FEE_BANDS.deferredPayStorage` (`:46`) is read only by it.
- The deferred-pay contract is recognized and collected gross (`src/farmbench/engine/marketing-contracts.ts:1269-1291`, `:832-989`).
- Fix: call the helper at contract creation/recognition, net the fee from the receivable and post it once to marketing expense; echo the computed fee so the caller cannot waive it.

## Medium

### F72-2 - Buyer-default haircut is unreachable [dead path]
- `marketing-contracts.ts#buyerDefaultKey` (`:151`) is read at `:857-926` but written only by unit tests (`tests/unit/engine/markets-lien-buyer-default.test.ts:225`, `:254`).
- Fix: add a production writer (collection failure or NPC buyer event) or remove the path and document that deferred-pay default is not modelled.

## Low

### F72-3 - Deferred-pay readout omits fee and standing
- The contract status path (`marketing-contracts.ts:1460-1468`) reports the receivable but not the projected fee, net, or buyer standing.
- Fix: add those fields once the fee is live.

## Passing checks (no finding)

- Receivable booked from state at delivery (`marketing-contracts.ts:1269-1291`, `:1460-1468`).
- Collection posts once on the due day and zeroes the receivable (`:832-913`).
- Haircut formula is applied once if the marker exists (`:854-890`).
- Caller fee/price arguments cannot waive anything because no fee argument exists.
