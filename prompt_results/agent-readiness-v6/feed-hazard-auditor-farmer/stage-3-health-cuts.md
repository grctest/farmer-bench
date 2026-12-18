# Stage 3 — Health cuts: does a dangerous active lot reach herd health and notices?

**Stage verdict: Partially functional.** The active-lot downgrade is live: the Night tick finds the active lot by persisted `feedLotId`, detects ingredient hazards, wet holding, damp, spoilage and copper mismatch, multiplies `feedQuality` by the hazard factor, and routes `hazardHealthPenalty`/`hazardMortality` into the shared sufficiency and mortality folds. The two gaps are observability: the named `FEED_HAZARD_LOT` notice is only produced for literal ingredient-name hazards (so damp/spoiled/wet-holding/copper lots are penalised silently), and the notice has no alert/enabling-tool projection (FH-03). There is also no direct dairy dump gate on the feed-hazard seam despite the helper note (FH-06).

## Evidence matrix

| Public tool / action | Registration & availability | Handler | Engine mutation | Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| (internal Night) active-lot hazard downgrade | n/a — no public action | `advanceHerdForTick` block L1426-1483 | `feedQuality *= factor`; `hazardHealthPenalty=(1-factor)*2`; `hazardMortality=(1-factor)*0.02`; pushes `FEED_HAZARD_LOT` notice | `createLivestockSystem` Night pass | reads `herd.feedLot.feedLotId` → `inventory[]`; writes herd health/condition and notices | notice only for literal ingredient hazards; no alert projection | health/condition cut lowers products and NAV | `engine/livestock-tick.ts#advanceHerdForTick` L1426-1483 | source-verified |
| hazard factor helper | n/a (pure) | `feedHazardHealthFactor(ppb, tolerance)` | none | called by tick L1464 | n/a | n/a | n/a | `engine/livestock-health.ts#feedHazardHealthFactor` L262-276 | source-verified |
| notice producer | n/a (pure) | `feedHazardLotNotice` → `feedHazardTrigger` → `feedHazard` | none | called by tick L1474 | n/a | `FEED_HAZARD_LOT` notice code | n/a | `engine/livestock-depth.ts#feedHazardLotNotice` L116-142, `#feedHazardTrigger` L91-104, `#feedHazard` L205-252 | source-verified |
| alert projections | `get_observation`, `get_herd_status` | `NOTICE_TOOL_BY_CODE` | none | n/a | n/a | **no** `FEED_HAZARD_LOT` entry; `WET_HOLDING_LIMIT`/`SILO_HEATING` do have entries | n/a | `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` L4406-4469 | source-verified |

## Trace (source-verified)

1. **Active lot resolution.** `hazardLot = state.inventory.find(lot.id === (herd.feedLot?.feedLotId ?? herd.feedQuality?.sourceId))` (L1426-1429). The hazard verdict is re-derived from persisted lot truth at Night, not from the caller's `feed` label. **Pass.**
2. **Hazard predicate.** `lotHazard = probe.hazardous || wetHolding || damp || spoilage || copperMismatch` (L1461-1462), where:
   - `probe = feedHazard(hazardLot.productId, feedNeedPerHead)` — matches only the literal ingredient strings `nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea` with caps 50/5/0.5/0.1 kg (`livestock-depth.ts#feedHazard` L205-252). Catalog product ids are SKUs such as `cattle-grain`, `hay`, `silage`, `mineral-mix`, so this branch rarely fires on a real stored lot.
   - `wetHolding = wetHoldingHours > wetHoldingLimitHours` (L1441-1444).
   - `damp = moisturePct > 18` (L1445).
   - `spoilage = storageQuality.storageLossPct > 0.1` (L1446).
   - `copperMismatch = assessCopperPoisoning(sheep, mineral-mix, …).poisoned` (L1451-1460).
3. **Health cut.** `factor = feedHazardHealthFactor(probe.risk==='high'||copperMismatch ? 4 : 2, 1)`. The helper (`livestock-health.ts:262-276`) returns `max(0, 1-(ppb-1)/1)`, so both 4 and 2 yield **factor 0** — `feedQuality` goes to zero, `hazardHealthPenalty = 2`, `hazardMortality = 0.02` (2% nightly). The factor is applied to `feedQuality` passed into `herdSufficiency` (`livestock-tick.ts:1508-1513`).
4. **Health/condition fold.** `herdSufficiency` (`livestock-tick-helpers.ts#herdSufficiency` L259-334) computes `nextHealthPct = max(0, healthPct - deficiency*1.5 - hazardHealthPenalty)` (L306-309) and a `targetOffset = -min(2, ((100-nextHealthPct)/100)*1.5 + hazardHealthPenalty)` (L317-320), smoothed into `conditionOffset` and `conditionScore` (L321-329). Health and condition therefore carry the hazard each tick and persist on the herd.
5. **Mortality fold.** `hazardMortality` is passed to the settle-mortality path (`livestock-tick-helpers.ts:404,432,464`) and added on Night only; see stage 4.
6. **Notice (defect).** `feedHazardLotNotice` is called with `ingredient: hazardLot.productId` and `amountKgPerHead: feedNeedPerHead` (L1474-1481). The producer calls `feedHazardTrigger(ingredient, amount)` → `feedHazard(ingredient, amount)`, which returns `triggered:false` for any SKU not literally named in its four-row table. Consequently a lot that is hazardous **only** via `wetHolding`, `damp`, `spoilage` or `copperMismatch` takes the health/mortality hit but produces no notice — the "first night on a hazardous active lot raises a named notice" comment at L1471-1472 is not true for those four cases. FH-03 (**source-verified**).
7. **Alert projection (defect).** Even when the notice is produced, `observe-alerts.ts#NOTICE_TOOL_BY_CODE` has no `FEED_HAZARD_LOT` entry; grep across `src/farmbench` finds the code only at `livestock-depth.ts:108,139`. The agent receives a notice message but no structured `enablingTool` projection pointing at `manage_feed_safety`. FH-03 (**source-verified**).
8. **Dairy dump note (defect).** `assessFeedHazard`'s `MYCOTOXIN_RISK` note says "dairy milk dumped" (`livestock-ration.ts:386-388`), but the dairy dump gates in `dairy-operations.ts` (tank temperature `tankDumpShare`, SCC `dumpShare`) do not consume the feed-hazard seam; the only live route is the health/condition hit lowering milk output indirectly through sufficiency. FH-06 (**source-verified**).

## Bottom line

The economic/biological effect is fully live and state-derived; the failure is in disclosure. Finding IDs: FH-03, FH-06.
