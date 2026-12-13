# Gate 8 - Valued and refused correctly

**Verdict: Pass with one low-severity gap.** Every milk outlet consumes persisted collection-time SCC, grade, tank temperature, screen and hold truth; a caller fat/protein/SCC/grade label cannot upgrade a lot.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_product product=milk`, `donate`, `manage_livestock action=sell` (cull), `send_to_processing` |
| Registration/availability predicate | Traceable milk lot; herd for live head; mapped cull product |
| Handler | `sellLivestockProduct` (`registry-livestock-sales.ts:477`), `milkOutletBlock` (`dairy-operations.ts:911`) |
| Engine mutation | Lot consumption, head/value removal for cull, screen/hold state |
| Scheduler/Night caller | Processor pickup settlement on Night |
| Persisted state | Lot `milkQuality` (fat, protein, SCC, multiplier, grade), herd `tankTempC`, `antibioticScreenPositive`, `milkHoldUntilTick`, `treatments` |
| Observation/alert | Sale refusal with block reason and enabling tool |
| Recovery action | Treat, cool, wait out withdrawal/hold, dump |
| Buyer/disposal gate | `milkOutletBlock`: lot block -> SCC rejection -> full dump; `milkSettlementMultiplier`; `milkAndBlock` at collection |
| Ledger/NAV settlement | Revenue `cash`/`livestock_sales`; inventory book value released; refusal pays zero and posts the disposal cost |
| Exact source symbol | `milkOutletBlock` (`dairy-operations.ts:911`), `MILK_OUTLET_OVERRIDE_KEYS` (`:863`), `milkSettlementMultiplier` (`:1232`), `blendMilkSettlementMultiplier` (`:1360`) |
| Evidence class | source-verified |

## Valuation and refusal

- Collection-time quality is frozen on the lot (`registry-livestock.ts:1980-2010`), and sale reads the lots, not the current herd (`settledMilkPricingFromLots` in `sellLivestockProduct:1177-1191`). A later SCC rise cannot reprice an earlier shipment; a second dirty lot cannot hide behind a clean one (`aggregateMilkLotQuality`).
- The shared outlet gate returns `LOT_BLOCKED`, `SCC_REJECTED` or `DUMPED` with zero payable and a posted disposal cost (`dairy-operations.ts:949-991`).
- Caller `fatPct`, `proteinPct`, `sccOverride`, `grade`, `premium`, `priceCents`, `buyer`, `outletOverride`, `tankTempC` and `antibioticScreenPositive` keys are echoed as ignored (`registry-livestock-sales.ts:483-522`, `MILK_OUTLET_OVERRIDE_KEYS`).
- A positive antibiotic screen refuses both collection and sale (`ANTIBIOTIC_SCREEN_POSITIVE`).
- A warm tank reaches the sale block through the unclamped head-weighted temperature (`headWeightedTankTempC`, finding N8 in the prompt's regressions).

## Gap

- `donate` consumes `lotConsumptionBlock` without the herd withdrawal probe (`community.ts:1461-1465`), so a withdrawn milk lot can be donated at zero cash while the processor outlet would refuse it. Standing is neutralized in NAV, so no premium is minted. Severity Low.
