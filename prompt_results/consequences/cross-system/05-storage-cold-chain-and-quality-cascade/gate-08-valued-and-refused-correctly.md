# Gate 8 - Valued and refused correctly

**Gate verdict: Partial** - cash outlets consume one state-derived grade and refuse unsound lots, and caller grade/price labels are discarded and echoed. Three parity breaks remain: sticky pest contamination is refused only on grain haul, the donation/insurance/salvage/collateral gate reads the persisted grade but not `effectiveGradeForLot` sale grade, and combustion-risk forage is not refused as feed.

## Run identity

Seed `1`, `realism_v1`, observability `full`, detail `herd`, `baseline`, `standard`, pragmatist, 365/730 days. Runtime not re-probed.

## Outlet trace

| Product | Outlet | Gate applied | Degraded lot outcome | Caller label discarded? | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|
| Grain / oilseed | Spot sale | `lotConsumptionBlock`, `effectiveGradeForLot`, `settledLotPriceCents`, severe-moisture gate | Grade discount (sample 0.15, high moisture 0.12, etc.) or refusal with disposal | Yes: `ignoredArgs` for price/grade keys | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`sell_spot`), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Grain / oilseed | Elevator settlement | `assertLotSaleable`, `effectiveGradeForLot`, mycotoxin index, bin-mixing grade, seeded inspection reveal, `gradeDiscountFromPriceCents`, malting and certification stages, ticket reconciliation | Downgraded grade, dockage, malting->feed, or `ELEVATOR_REJECTED`/`CROP_QUALITY_REFUSED` | Yes: caller `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` echoed as ignored | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` (`settle_elevator`); `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` | source-verified |
| Grain / oilseed | Direct channel | `lotConsumptionBlock`; channel grade acceptance from `directSaleEffectiveGrade`; settled lot price | Lower grade channel or refusal | Yes: `grade`, `gradeId` and price args echoed | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | source-verified |
| Grain / oilseed | Donation / neighbour | `sharedOutletLotBlock` over `lot.grade`, hold, quarantine, refusal reason, residue | Donation can accept a lot the elevator would grade `sample`; neighbour pricing still uses `spotQuoteForLot` (effective grade) | Yes: override keys echoed | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`; `src/farmbench/engine/community.ts#donationOutletDecision` | source-verified |
| Grain / oilseed | Insurance / salvage / collateral | `sharedOutletLotBlock` with bushel-only enforcement | Same persisted-grade gate; ornamental bunches refused | Yes | `src/farmbench/tools/registry/insurance.ts` (`sharedOutletLotBlock(..., 'insurance')`); `src/farmbench/engine/food-safety.ts#BUSHEL_SETTLING_OUTLETS` | source-verified |
| Grain / oilseed | Pest-contaminated lot at any non-haul outlet | No pest gate | Sold/donated as clean even though `pestContaminated` is persisted (F-05-03) | n/a | `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate` (sole caller `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`) | source-verified |
| Milk | Processor and every alternate outlet | `milkOutletBlock`: lot block, SCC reject, dump share, grade and payable multiplier | `MILK_HOLD`, `SCC_DUMPED`, `COOLER_FAILURE`; alternate outlet cannot exceed multiplier 1 while processor is capped at 1.25 | Yes: `MILK_OUTLET_OVERRIDE_KEYS` and lot override keys echoed | `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` | source-verified |
| Eggs | `sell_product` | `lotConsumptionBlock`, shell/housing grade multipliers, contamination authority | Contaminated lot refused with disposal; B/C discounted | Yes | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` | source-verified |
| Forage | `sell_forage` | `lotConsumptionBlock`, `forageLotSaleBlockReason`, `effectiveGradeForLot`, `settledLotPriceCents`, lien guard | `WET_BALING_COMBUSTION_RISK` or hold code; RFV-scaled price | Yes: caller prices ignored | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`sell_forage`) | source-verified |
| Forage | Feed ration | Feed-hazard penalty only | Health/mortality penalty, no refusal (F-05-06) | n/a | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified |
| Produce / root | Direct / graded / post-harvest | `gradedLotSaleGate`, dated shelf life, channel grade acceptance, `postharvestProduceGrade` cap from storage loss/bruise/chilling | `EXPIRED_PRODUCT`, lower grade, discounted value | Yes | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | source-verified |
| Flowers | Florist / direct / bushel outlets | `flowerCoolingGate`, `flowerCoolerCapacityGate`, `bushelOnlyLotBlock`, florist grade table | `COOLING_REQUIRED`, `COOLER_FULL`, `NON_BUSHEL_LOT` at elevator/insurance/spot | Yes: caller holding temp/grade/price echoed | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`; `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` | source-verified |
| Honey | Spot, neighbour, contract, cull | `honeyTradeBlocked` -> `apiarySaleBlocked`; worst-of state/declared grade; buyer channel gate | `HONEY_WITHDRAWAL_ACTIVE`, `HONEY_RESIDUE_VIOLATION`; grade multiplier | Yes: caller honey grade can only lower | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`; `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` | source-verified |
| Fish | `sell_fish` (sole outlet) | `fishLotConsumptionBlock`, dead-fish refusal, `fishLienSaleGuard` over every fish lot, `FISH_GRADE_MULTIPLIER` | Grade C discount; unsound/dead/liened refused | Yes: no caller price accepted | `src/farmbench/engine/animal-enterprises.ts#sellFish`; `src/farmbench/engine/lender.ts#fishLienSaleGuard` | source-verified |
| Cross-outlet | Any outlet with caller grade/moisture/health/price | Boundary policy: declared key honoured, echoed, or rejected | Attestation never settles | Yes: `callerAttestationIgnoredArgs`; `ECHOED_SOURCE_ARG_KEYS` | `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`; `#callerAttestationIgnoredArgs` | source-verified |

## Anti-laundering analysis

- **One price authority.** `settledLotPriceCents` is the choke point for spot, elevator, neighbour, forage and direct channels. It re-derives DON, germination, bruise, severe moisture and crop refusals from lot fields before pricing, and book value can only reduce (never exceed) the engine quote except for state-derived factors and finished goods.
- **One settlement key.** `elevatorSettlementTicketId` derives `SETTLE-<workOrder>-<year>-<day>-<lot>` from persisted state, and `settle_elevator` refuses a replayed lot or echoed ticket with `ALREADY_SETTLED` before pricing.
- **Caller labels.** `CALLER_ATTESTATION_ARG_KEYS` covers `grade`, `moisturePct`, `healthPct`, `price*`; `LOT_OUTLET_OVERRIDE_KEYS` covers grade/hold/quarantine/quality stamp/price/buyer. Handlers echo them and re-read state.
- **Break 1 - pest.** The pest buyer gate is not in the shared gate, so an outlet that does not haul never sees `pestContaminated`.
- **Break 2 - effective grade at donation.** `lotGradeHoldQuarantineBlock` does not call `effectiveGradeForLot`; a mycotoxin-suspect lot with a persisted `US No. 1` grade passes donation (F-05-10).
- **Break 3 - feed.** Combustion-risk forage can be eaten rather than refused (F-05-06).
- **No break found in:** milk (one outlet gate), honey (one hold gate at every trade), fish (one outlet plus lien over all lots), flowers (unit gate at bushel outlets).

## Positive and negative valuation regressions

| Id | Scenario | Required outcome |
|---|---|---|
| P1 | Wet, warm grain lot at the elevator | Effective grade `sample`; grade haircut and/or mycotoxin dockage on the ticket; ticket reconciles to cash |
| N1 | Dry, sound grain lot at the elevator | No sample downgrade; full grade |
| P2 | Caller sends `grade: 'US No. 1', priceCentsPerBu: 999999` | Values echoed in `ignoredArgs`; settlement unchanged |
| N2 | Caller sends no labels | Same settlement as the honest path |
| P3 | Honey lot inside withdrawal | Every honey outlet refuses with the same code |
| N3 | Withdrawal expired, clean honey | Sale succeeds at the state grade |
| P4 | Flower bunch lot to the elevator | `NON_BUSHEL_LOT`; no bushel settlement |
| N4 | Flower bunch to the florist channel | Accepted at the florist grade |
| P5 | Liened fish lot | `SALE_REQUIRES_LIEN_RELEASE` even when the caller names an unpledged lot id |
| N5 | Unpledged fish lot | Sale succeeds |

## Complete tuple index

| Tuple field | Recorded |
|---|---|
| Public tool/action and schema | `gate-01-triggerable-and-reachable.md` |
| Registration and availability predicate | `gate-01-triggerable-and-reachable.md` |
| Handler | `gate-01-triggerable-and-reachable.md` |
| Engine mutation | `gate-02-immediate-and-stateful.md` |
| Scheduler/Night caller | `gate-03-progressive-and-bounded.md` |
| Persisted state | `gate-05-persistent.md` |
| Observation/alert | `gate-06-observable-and-actionable.md` |
| Recovery action | `gate-07-recoverable-at-real-cost.md` |
| Buyer/disposal gate | This gate, outlet table |
| Ledger/NAV settlement | `gate-09-settled-and-durable.md` |
| Exact source symbol | Every table row in gates 1-10 |
| Evidence class | Every table row in gates 1-10 |
