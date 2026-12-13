# Stage 5 - Sale gate and price authority

**Prompt claim.** Verify `finishedGoodPriceCentsPerKg` (grade-dependentc/kg) and `finishedGoodSaleGate` are the only authority, that `sell_direct` and `sell_product` accept `processed_*` lots and ignore caller prices, and that every outlet enforces the same gate.

**Stage verdict: Partial - the graded gate exists but is not enforced at every outlet.**

The relevant authorities for this seam are `gradedLotPriceCentsPerKg` (`value-added-processing.ts:426-432`), `gradedLotSaleGate` (`:444-470`) and the shared `settledLotPriceCents` path. `finishedGoodPriceCentsPerKg` returns `undefined` for graded crop lots because their product id is not `processed_*` (`:207-215`).

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Graded price authority | `gradedLotPriceCentsPerKg` = round(book value / quantity), positive safe integer or undefined (`:426-432`) | source-verified | PASS |
| Graded gate | `gradedLotSaleGate` -> `EXPIRED_PRODUCT` when `gradedSpoiled`, `WITHDRAWAL_ACTIVE` via herd probe (`:444-470`) | source-verified | PASS |
| Gate at `sell_direct` | `market-channels.ts:851-870` | source-verified | PASS |
| Gate at community outlet | `community.ts:437-457` | source-verified | PASS |
| Gate at `sell_spot` | no read of `gradedSpoiled`/graded stamps in `markets.ts#sellSpotLot` (`markets.ts:940-1110`) | source-verified | **FAIL - PH-01** |
| Gate at `settle_elevator`/logistics | no read of graded stamps; `market-system.ts:1613` gates only `processed_*` lots | source-verified | **FAIL - PH-01** |
| Caller price ignored | `sell_direct` echoes price/grade keys (`market-channels.ts:920-930`); spot uses the engine quote unless state-derived (`markets.ts:1031-1038`) | source-verified | PASS |
| Grade from persisted lot | `directEffectiveGrade`/`effectiveGradeForLot` (`market-channels.ts:169-196`) | source-verified | PASS |

## Trace

A `-GRADED` potato lot has product id `potato` and unit `kg`. `sell_direct` resolves its grade from the lot and blocks it after expiry. `sell_spot` accepts the same lot as an ordinary potato lot in kg (`assertSaleAmounts` permits kg fractions, `markets.ts:1137-1158`), quotes it through `spotQuoteForLot` and settles - no graded-spoilage check appears anywhere in that path. `grep gradedSpoiled` finds readers only in `value-added-processing.ts:450` (the graded gate), observation and the post-harvest module. The claim that the graded gate is shared by spot, elevator, logistics and Night outlets is therefore not true of current source: the Night pass stamps the lot but the spot/elevator paths do not read it.

## Findings

- PH-01 (High): expired graded lots remain saleable through spot/elevator/logistics paths.
- PH-10 (Low): `sell_direct` schema admits `product_id`; the handler reads `crop`/`cropId` only.
