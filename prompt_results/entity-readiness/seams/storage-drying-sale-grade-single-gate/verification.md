# Verification — storage → drying → sale-grade

## Frame

Seed **7**, ruleset `standard`, opening with a harvested wet grain lot, bin capacity and dryer fuel, horizon 365 days / 1460 ticks. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings and symbol citations |
| committed-artifact | `lat.md/crops.md`, `lat.md/marketing-channels.md`, `lat.md/invariants.md`, README, CHANGELOG |
| runtime-probed | None |
| historical | Prior reports — used only to frame probe candidates |

## Source symbols read

`storage-logistics.ts#binMixingDecision`, `drying.ts` (`dryGrainLot`, `estimateDrying`, `effectiveGradeForLot`, `mycotoxinRiskIndex`, `lotBinTemperatureC`), `crop-quality.ts#advanceStoredCropQuality:1005-1204`, `agronomy.ts:1581`, `elevator.ts#buildSettlementTicket:871`, `tools/registry/storage.ts:700-838,1775`, `tools/registry/logistics.ts:824,1611,1838`, `tools/registry/community.ts:572,915`, `tools/registry/market-channels.ts:129`, `tools/registry/markets-tool-sell-spot.ts:518`, `engine/markets.ts:742,853`, `engine/scoring.ts#computeNav`, `engine/market-system.ts:326-370`.

## Gap re-verification summary

| Prompt stage | Current source | Disposition |
|---|---|---|
| Bin truth | state-derived spread | **resolved** |
| Storage decay | nightly grade/value writer; no temperature rewrite | **open SD-03** |
| Drying authority | bounded, zero-cost second pass | **resolved** |
| Single grade gate | one function, multiple outlets; ticket inputs not universal | **open SD-01/SD-02** |
| Settlement | balanced ticket, NAV once | partial |

No source, test, config, `lat.md`, prompt, golden or reference artifact was modified.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/lender.ts#recordWarehouseReceipt/#warehouseReceiptKey`, `engine/crop-quality.ts#publishedTestWeightBandForCrop/#harvestGradeForCrop/#advanceStoredCropQuality`, `engine/storage-logistics.ts#binMixingDecision`, `engine/drying.ts#dryGrainLot`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 2 resolved finding group(s), 2 still open (CLN-01, SM-03).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
