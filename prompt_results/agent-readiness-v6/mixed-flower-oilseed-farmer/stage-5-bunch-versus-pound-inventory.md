# Stage 5 — Bunch versus pound inventory (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Flowers stay in integer `bunch` units; oilseed stays in `lb`/bushel; no `bu` fallback converts a flower lot.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| quote-unit authority | `engine/markets.ts:211-240` quote-unit overrides; `bushelOnlyCropBlock`/`bushelOnlyLotBlock` (`:557-571`) | source-verified | supported |
| root-weight detection | `engine/storage-logistics.ts#isRootWeightUnit` (`:74`), `consumeInventoryQuantity` | source-verified | supported |
| flower lot quantity | `engine/flower-contract.ts#flowerBunchesToPounds` (`:87`) converts only for nutrient/yield reporting, not sale unit | source-verified | supported |
| flower sale unit | `flower-contract.ts#FLOWER_SALE_UNIT='bunch'` (`:25`) | source-verified | supported |
| positive graded lot | `postharvest.ts#processHarvestLot`, `crop-completion.ts:1305-1324` | source-verified | supported |

**Trace:** harvest → lot with booked unit → `consumeInventoryQuantity` validates unit at sale → ledger. A flower bunch cannot be reinterpreted as a bushel (`markets.ts:733-736` refuses ornamentals in bushel spot), so no cross-enterprise unit forgery is possible.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: MX-07 open — no dedicated flower NAV bucket. Current symbols: `varietiesForCrop`, `FL-${order.id}` lot prefix, `L-${order.id}`, `flower_cull`, `oil_crush`, `isFlowerLot`. Historical stage analysis above is retained.
