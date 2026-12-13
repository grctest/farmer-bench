# Gate 8 - Valued and refused correctly

**Verdict: Pass with two low-severity provenance gaps.** Every beef outlet I traced reads persisted herd truth for price and refusal; no caller-supplied grade, price or clear flag changes the settlement.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=sell`; auction in `manage_livestock action=auction` (`src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`); `cull_livestock`; `send_to_processing`; `sell_product` for `beef-calf`/`cull-cow`; `donate` |
| Registration/availability predicate | Herd exists, live head > 0, product mapped to a species (`speciesForLivestockProduct`), lot traceable |
| Handler | `sellLivestock` (`registry-livestock.ts:2720`), `liveHeadSaleGateBlock` (`:2640`), `cullQuoteForHerd` (`:2588`), `sellLivestockProduct` (`registry-livestock-sales.ts:477`), `auctionSale` (`livestock-processing.ts:677`), `processorDeliveryAcceptance` (`:964`) |
| Engine mutation | Head/value removal (`removeHeadAndValue`), movement rows, lot consumption, reputation |
| Scheduler/Night caller | Processor pickup is a scheduled receivable settled by the Night tick (`livestock.ts:663-739`) |
| Persisted state | `movements`, `treatments`, `disease`, `clinicalSick`, `quarantineUntilDay`, `materialVectorEpisodeIds`, `procedures`, `conditionScore`, `healthPct`, `scc`/`mastitis` (dairy) |
| Observation/alert | `withdrawal`, `standstill`, `welfare` issues published before the sale attempt |
| Recovery action | `standstill_status`, `treat`, vet clearance, disposal |
| Buyer/disposal gate | `livestockSaleGate` (`livestock-sale-gate.ts:476`): CLINICAL_SICK -> STANDSTILL -> QUARANTINE (disease, bought-in, material vector) -> CONTROL_ZONE/STANDSTILL radius -> withdrawal -> DEADSTOCK -> CERTIFICATE -> maturity. `processorDeliveryAcceptance` adds welfare floor and weight bands |
| Ledger/NAV settlement | Live sale: cash/livestock_sales plus `livestockSaleBookValueEntries` and `livestockWriteOffEntries` (`registry-livestock.ts:2956-2983`); product sale: cash/receivables + inventory/livestock_sales (`registry-livestock-sales.ts:1499-1532`); NAV via `computeNav` |
| Exact source symbol | `livestockSaleGate`, `LIVESTOCK_SALE_GATE_CODES` (`livestock-sale-gate.ts:73-87`), `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` (`:94`), `cullValueCents` (`livestock-breeding.ts:90`), `calfCullGrade` (`livestock-processing.ts:1041`), `calfPreSaleQuote` (`:1061`) |
| Evidence class | source-verified |

## Valuation chain

- **Live cull sale:** `liveSaleListedPriceCentsPerHead` (catalog/market) -> `cullClassForHerd` (state: condition, age, SCC, days open, lameness) -> `cullPriceCurve` -> `procedureSaleMultiplier` -> `welfarePremiumMultiplier` -> transport welfare payout multiplier (`registry-livestock.ts:2788-2923`). A sick, thin or lame cow therefore prices below a prime one.
- **Auction:** the same `livestockSaleGate` result is required first; the bid ladder spread comes from persisted buyer standing (`auctionSpreadFractionForState`), not from a caller argument (`registry-livestock-depth.ts:414-430`).
- **Calf/cull product:** `calfCullGrade` uses condition, welfare and weight; `gradeMultiplier` converts it to a price (`livestock-processing.ts:1041-1099`). `send_to_processing` derives the grade from the herd and ignores caller labels (`markets.ts:1637-1665`).
- **Butcher refusal:** `processorDeliveryAcceptance` refuses clinical sickness, quarantine, withdrawal, welfare below `WELFARE_MINIMUM_STANDARD = 50`, underweight and overweight loads (`livestock-processing.ts:964-1024`).

## Anti-laundering checks

- Caller `priceCentsPerHead`/`priceCentsPerKg` on a live sale are echoed as ignored (`registry-livestock.ts:2742-2752`); caller `cullClass` is accepted only when *more* discounted than the state class (`:2764-2779`).
- Caller `grade`, `qualityStamp`, `buyer`, milk/egg overrides on product sales are echoed as ignored (`registry-livestock-sales.ts:483-522`).
- Movement clear flags `certificateOnFile`, `withdrawalCleared`, `quarantineCleared` etc. are listed in `IGNORED_MOVEMENT_CLEAR_FLAGS` and never honoured (`src/farmbench/engine/livestock-movements.ts:83-103`).
- Forced eviction through the avian-ban path still leaves an evasion marker priced by the gate at 25,000 cents (`livestock-movements.ts#movementEvasionFromHerd`, `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`).

## Gaps

- **Donation does not pass withdrawal truth:** `donate` calls `lotConsumptionBlock(lot, clock, { seed })` without `withdrawalActive` (`src/farmbench/tools/registry/community.ts:1461-1465`), although the helper's own contract says callers must pass the resolved withdrawal probe. A withdrawn `cull-cow` lot can therefore be donated (no cash, but standing gain) while the herd sale gate would refuse it. Severity Low.
- **Head removal at product sale is not lineage-bound:** `sellLivestockProduct` picks the first herd of the product species with enough head (`registry-livestock-sales.ts:1393-1400`) rather than the lot's source herd. In practice cull lots carry `headAlreadyRemoved`, so the branch is narrow; still, the chosen herd can differ from the lot provenance. Severity Low.
