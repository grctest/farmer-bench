# Stage 4 - Grade gate

Stage question: does crossing the sample-grade threshold force `sample` in `effectiveGradeForLot` at every outlet, ignoring a caller label?

## What works

- `effectiveGradeForLot` is state-derived: persisted refusal -> `sample`, crop refusal matrix, bruise ceiling, chilling, then the co-storage-composed mycotoxin index against the threshold (`src/farmbench/engine/drying.ts:1383-1474`). A caller `grade` argument cannot clear a persisted refusal or the index.
- The gate is shared by the outlets that read it: `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:170-195`), elevator settlement (`src/farmbench/tools/registry/logistics.ts:1738-1760`), Night limit-order fills through `spotQuoteForLot` (`src/farmbench/engine/market-system.ts:1741`; `src/farmbench/engine/markets.ts:852-937`), and coop delivery (`src/farmbench/tools/registry/community.ts:663`).
- `sell_spot` runs its own cap, `settlementGradeCapForLot`, with the same threshold and the same DON composition, and applies it to the price (`src/farmbench/engine/crop-quality.ts:2641-2678`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:620-700`).
- The sample discount is canonical: `sample` 0.15 (`src/farmbench/engine/grade-discounts.ts:21-67`), applied once through `qualityAdjustedPriceCents` (`src/farmbench/engine/market-sale-paths.ts:398-406`).
- A caller price label is ignored: `sell_spot` rejects caller price args (`CALLER_PRICING_IGNORED`) and settlement uses the engine quote (`src/farmbench/tools/registry/markets-tool-sell-spot.ts` price-arg guard; `src/farmbench/engine/market-sale-paths.ts:474-715`).

## What is broken or missing for an AI agent

- **The gate fails open on a moisture-less hazardous lot.** `effectiveGradeForLot` calls `ownMycotoxinRiskIndexForCoStorage`, which returns `null` when `moisturePct` is missing and the gate then returns the persisted grade (`src/farmbench/engine/drying.ts:1465-1466`, `1561-1564`). `settlementGradeCapForLot` fails closed on the same state: a bushel lot with no moisture and wet hours or DON is capped (`src/farmbench/engine/crop-quality.ts:2663-2668`). Two outlet gates therefore disagree on the same lot, and the shared one is the lenient one (F63-3).
- **Two sample authorities with different inputs.** `effectiveGradeForLot` includes cross-lot co-storage contagion (`coStoredMycotoxinRisk`, up to 25 index points, `src/farmbench/engine/drying.ts:1465-1473`, `1482-1485`, `1541-1560`) and bruise/chilling; `sell_spot`'s `settlementGradeCapForLot` includes neither (it handles bruise/DON later in `settledLotPriceCents` but not co-storage). A co-stored lot can be `sample` in the quote/Night fill and pay a higher grade at spot (F63-5).
- **The sample cap needs a published test-weight band.** `suspect` is `band !== undefined && risk >= threshold` (`src/farmbench/engine/crop-quality.ts:2661-2668`), so a lot whose crop has no published test-weight band (root/produce classes) is never capped by the index on the spot path even at index 100. All grain/oilseed profiles publish a band (`src/farmbench/catalog/data/grain-handling.json`), so this affects non-grain lots only (F63-8).
- **Barley at DON >= 50 is refused, not merely docked.** `cropQualityRefusal` returns `zeroPayable: true` for barley at `MALTING_DON_REJECT_RISK_PCT` (`src/farmbench/engine/crop-quality.ts:2315-2321`), which becomes a sale refusal with zero payable (`src/farmbench/engine/market-sale-paths.ts:571-577`, `154-161`); the only exit is paid disposal (`src/farmbench/engine/food-safety.ts:674-693`, `701`). This is stricter than "sample" and worth stating explicitly to the agent, since no grade discount applies - the lot has no cash outlet.

## Verdict

The gate is real and shared at every grain outlet and ignores caller labels, which resolves the old advisory-only suspicion. The remaining defects are the fail-open moisture case, divergent gate inputs, the band guard and the undocumented barley refusal cliff.
