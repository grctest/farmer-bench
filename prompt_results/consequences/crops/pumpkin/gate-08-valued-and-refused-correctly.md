# Gate 8 — Valued and refused correctly (pumpkin)

Verdict: **Partially functional** (source-verified; not re-probed).

Every outlet reads the same persisted lot truth and no caller label upgrades a bruised or chilled lot. But no pumpkin outlet refuses a damaged lot, the `fresh_pumpkin` premium is not withdrawn from a chilled/rotted lot, and the rot grade the produce holding writes is not recognised as unsound.

## Trace tuple

| Element | Record |
|---|---|
| Public tool/action and schema | `sell_spot` (E), `sell_direct` (M/A/E), `settle_specialty_contract` (M/A/E), `donate` (M/A/E), `process_harvest_lot`. |
| Registration/availability predicate | `registry.ts#availableToolsForState`; phase-only. |
| Handler | `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `tools/registry/market-channels.ts#marketChannelsToolEntries`; `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`; `tools/registry/community.ts` donate. |
| Engine mutation | `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/markets.ts#sellSpotLot`; `engine/drying.ts#effectiveGradeForLot`; `engine/crop-quality.ts#cropQualityRefusal`; `tools/registry/markets-specialty.ts#postSpecialtySettlement`. |
| Scheduler/Night caller | Sale is agent-invoked in an interactive phase; forward-contract settlement runs at Night. |
| Persisted state | Lot `grade`, `bruisePct`, `storageQuality.chillingPct/storageLossPct`, `refusalReason`; cash and `crop_sales`; inventory quantity. |
| Observation/alert | Sale preview fields (`priceCentsPerUnit`, `grade`, `mycotoxinRisk`, `ignoredArgs`, `disposal`); `get_market_channels`; `get_food_safety_status`. |
| Recovery action | Sale refusal returns the enabling tool (`sign_forward_contract`, `sample_lot`, `get_food_safety_status`); disposal where a tool exists. |
| Buyer/disposal gate | The refusal matrix below. |
| Ledger/NAV settlement | `sellSpotLot` posts cash/receivables debit and `crop_sales` credit; `postSpecialtySettlement` posts the same; `computeNav` sees the remaining inventory. |
| Exact source symbols | `engine/grade-discounts.ts#GRADE_DISCOUNTS` (15-67); `engine/market-sale-paths.ts#settledLotPriceCents` (476-718), `#cropQualityRefusal` is in `engine/crop-quality.ts` (2309-2405); `engine/drying.ts#effectiveGradeForLot` (1390-1473); `engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` (1069-1072), `#contractSaleMode` (1082-1091); `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` fresh_pumpkin (888-912). |
| Evidence class | source-verified |

## Valuation authority

- `settledLotPriceCents` takes the lot's persisted grade and applies `qualityAdjustedPriceCents` through `GRADE_DISCOUNTS`: `B` = 10 %, `C` = 28 %, `immature` = 20 %, `chilled` = 25 %, `rotted` = 40 %, `sample` = 15 %. All pumpkin-emitted grades have a row.
- `effectiveGradeForLot` adds the persisted bruise and chilling ceilings: bruise ≥ 25 → `C` (produce), bruise ≥ 10 → `B`; any persisted `chillingPct` on a US No. 1/A/US No. 2 lot → `chilled`.
- `sell_spot` converts the bushel market quote to the catalog pound price for a produce lot and passes the lot grade through `settlementGradeCapForLot`; the lot's booked value can only cap, never raise, the payable price (finished goods excepted).
- `sell_direct`, `settle_specialty_contract` and `sell_spot` all call the same `settledLotPriceCents`; caller `grade`, `price`, `premium` keys are echoed in `ignoredArgs` and never read.
- `buildSettlementTicket` is the elevator/bushel ticket path; a pumpkin lot is pounds and never reaches it (`haul_load` refuses non-`bu` lots, and `spot_elevator` does not list pumpkin). Pumpkin settlement is `settledLotPriceCents` → `sellSpotLot`/`postSpecialtySettlement`.

## Refusal matrix as implemented

| Condition | Code | Where | Pumpkin reachable |
|---|---|---|---|
| No open forward/specialty contract | `NO_CONTRACT` + `sign_forward_contract` | `settledLotPriceCents` 582-587 | Yes (strict crop) |
| Crop-explicit refusal (dry bean moisture/splits/FM, barley DON/malting) | `CROP_QUALITY_REFUSED` | `cropQualityRefusal` | **No pumpkin row** |
| Unsound lot (hold, quarantine, `UNSOUND_LOT_GRADES`, persisted refusal) | `UNSOUND_LOT` / `RESIDUE_HOLD_ACTIVE` | `lotGradeHoldQuarantineBlock` | Only for grades in the set; **`rotted` is not** |
| Severely wet grain | `ELEVATOR_REJECTED` | `sell_spot` 505-530 | Not for produce (no severe gate) |
| Channel does not accept the crop | `VALIDATION_ERROR` | `sell_direct` 526-555 | Pumpkin is listed at `direct_local`, `direct_csa`, `food_hub` |
| Channel does not accept the grade | `UNACCEPTED_GRADE` | `sell_direct` 669-796 | Only `cull` is excluded for pumpkin |
| Missing programme paperwork | `MISSING_DOCUMENT` | `settle_specialty_contract` 1004-1031 | Yes for `fresh_pumpkin` |
| Identity gates failed | `IDENTITY_GATES_FAILED` | 1159-1227 | `fresh_pumpkin` gates always pass |
| Contract/lot already settled | `ALREADY_SETTLED` | 1032-1038 | Yes when a contract id is given |

## Bypass attempts

| Attempt | Result | Evidence |
|---|---|---|
| Relabel the grade/price at sale | Ignored; the persisted grade is read. | `lotQualityPricingInputs`, `ignoredArgs`.
| Split the lot | No split tool; a partial sale leaves a remainder with the same persisted grade and `storageQuality`. | `consumeInventoryQuantity`.
| Sell to another buyer | Every crop outlet calls the same `settledLotPriceCents`. | sell paths above.
| Donate a damaged lot | Accepted unless it is in `UNSOUND_LOT_GRADES`; `rotted` is accepted (F-06). No cash is minted, but standing is. | `donate` 1386-1524.
| Feed diversion | Only `canola_oil` has a feed-diversion branch; no pumpkin diversion. | `markets-specialty.ts` 1160-1212.
| Insurance | No pumpkin RMA profile exists (`RMA_CROP_PROFILES` covers corn, corn_early, soybean, sunflower, canola), so there is no pumpkin indemnity path to launder a loss. | `calibrated-finance.ts:134-206`.
| Forced sale | Only unsound fruit/flower lots auto-dispose; a pumpkin lot with a saleable grade exits through a normal sale. | `disposeRefusedLotForForcedSale`.
| Token contract | Any open contract for the crop satisfies the strict gate regardless of buyer, quantity or outlet (F-13). | `hasOpenBuyerContract`.

The one pumpkin-specific refusal gap is the specialty buyer: a `chilled`, `rotted`, `C` or `immature` lot is accepted at every channel that lists pumpkin (`direct_local`, `direct_csa`, `food_hub`; there is no pumpkin processor outlet), and a `fresh_pumpkin` settlement pays its premium on top (F-01).
