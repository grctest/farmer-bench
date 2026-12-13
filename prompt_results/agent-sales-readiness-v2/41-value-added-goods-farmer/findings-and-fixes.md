# Findings and fixes - 41 value-added goods farmer

Verdict: **partial**. Finished-good prices and spoilage rejection are live and cash really posts, but an expired lot can block all sales of its product, the refusal gives no recovery path, and buyer standing is written without pricing. Severities: **2 high, 6 medium, 5 low**. Source-only audit: runtime not re-probed.

## High

### H1 - An expired first lot blocks every sale of the same finished product
- Evidence: `sellFinishedGoodLot` picks the first matching lot
  (`src/farmbench/tools/registry/markets.ts:186-191`); the finished-good branch
  of `sell_product` has no `lotId` argument (`markets.ts:915-950`); the gate
  refuses the expired lot (`:234-240`).
- Fix: accept `lotId` or select the first non-expired lot; report the blocking
  lot.

### H2 - The spoilage refusal drops the enabling tool and lot id
- Evidence: `sell_product` returns `{product, quantity}` on failure
  (`markets.ts:935`); the gate's code is mapped at `:235-240` with no
  `enablingTool`.
- Fix: return `lotId` and `enablingTool: 'dispose_expired_finished_good'`.

## Medium

### M1 - Sale blocks by date while disposal requires the spoiled stamp
- Evidence: `finishedGoodSaleGate` checks the date
  (`src/farmbench/engine/value-added-processing.ts:542-548`);
  `disposeExpiredFinishedGood` requires `batch.spoiled`
  (`value-added-processing.ts:1157`), which is only set by the Night pass
  (`:1033-1110`).
- Fix: compute expiry in the disposal precondition too.

### M2 - Buyer standing is written but never priced
- Evidence: `buyerStandingBlock` only blocks blacklist
  (`markets.ts:176-177`); no `getBuyerStanding` multiplier is applied
  (`markets.ts:247-260`), while `recordBuyerSale` writes reputation
  (`:261`).
- Fix: pass the standing score into settlement or document standing-blindness.

### M3 - `PROCESSING_LINES` is not catalog-loaded and prices are uncalibrated
- Evidence: engine constant (`value-added-processing.ts:56-199`), price map
  (`:207-215`); no catalog rows, provisional register entry or calibration band.
- Fix: load from catalog with provenance and add calibration bands.

### M4 - Traceability failure is reported as residue rejection
- Evidence: `finishedGoodSaleGate` can return `TRACEABILITY_INCOMPLETE`
  (`value-added-processing.ts:549-551`) but `sellFinishedGoodLot` maps every
  non-withdrawal, non-expiry block to `RESIDUE_REJECTED`
  (`markets.ts:235-240`).
- Fix: map the code faithfully.

### M5 - No cost basis or realized margin in the sale receipt
- Evidence: the sale returns `priceCentsPerKg` and `revenueCents`
  (`markets.ts:941-948`); the batch cost basis exists at
  `value-added-processing.ts:872-875` but is not returned.
- Fix: return `costBasisCents` and `marginCents`.

### M6 - Pre-expiry alert points at the wrong outlet
- Evidence: the warning sets `enablingTool: 'sell_direct'`
  (`value-added-processing.ts:1125`) while finished goods sell through
  `sell_product` (`markets.ts:915`).
- Fix: name `sell_product` (and `sell_direct` as the alternative).

## Low

### L1 - Register price never moves
- Evidence: `finishedGoodPriceCentsPerKg` returns a constant
  (`value-added-processing.ts:207-215`).
- Fix: add a bounded market/seasonal adjustment or publish `fixed` provenance.

### L2 - Processing lines never wear
- Evidence: the line structure is built at condition 100
  (`value-added-processing.ts:700-706`); no wear/repair path.
- Fix: add condition wear and repair.

### L3 - No per-lot expiry in observation
- Evidence: `valueAddedObservation` reports counts only
  (`src/farmbench/engine/observe-alerts.ts:2188-2200`).
- Fix: add soonest expiry and lot ids.

### L4 - The sale helper is private and its logic is duplicated
- Evidence: `sellFinishedGoodLot` (`markets.ts:156`) is not exported;
  `sell_direct` re-implements the finished-good gate/price
  (`src/farmbench/tools/registry/market-channels.ts:873-891`).
- Fix: export and share one helper.

### L5 - Packaging shelf-life bonus is not a published field
- Evidence: added at `value-added-processing.ts:891-893`; not listed in the
  status profile.
- Fix: publish it.
