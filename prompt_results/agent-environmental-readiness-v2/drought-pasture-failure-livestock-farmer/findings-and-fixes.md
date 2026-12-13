# Findings and fixes - drought and pasture failure

Fresh source-only audit. Every finding is source-verified at file/symbol level
in the current tree. No runtime probe, dispatcher probe or live model provider
was run (RULES.md), so no finding claims a runtime outcome. Carried items were
re-checked against current source.

Summary: **0 High, 8 Medium, 3 Low**.

## LIVE-01 - Herd status drought factor is regime-only while settlement is event-or-regime

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/foundation.ts#herdStatus` (`673-675`);
  settlement `src/farmbench/engine/livestock.ts#createLivestockSystem` (`377`)
  via `src/farmbench/engine/events.ts#droughtActiveForState` (`473-482`)
- Why: during an active `drought` event with a non-drought climate regime,
  `get_herd_status` reports `droughtForageFactor: 1` while the Night pass
  applies the 0.1 drought factor.
- Exact fix: use `droughtActiveForState(state, state.clock)` in `herdStatus`.
- Regression, positive: an event-only drought shows the same non-1 factor the
  tick applies.
- Regression, negative: a neutral state keeps the factor at 1.

## LIVE-02 - The `severe_drought` catalog event is unwired everywhere

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/catalog/data/events/events.json` (`311`); metadata only
  at `src/farmbench/engine/calibrated-weather.ts:343`; checks at
  `src/farmbench/engine/events.ts#droughtActiveForState` (`473-482`) and
  `src/farmbench/engine/water-rights.ts#droughtSeverityForState` (`310-319`)
- Why: a 10%/year event with notices triggers no drought mechanics, so an
  agent reacting to "severe drought" sees no pasture, water or aid consequence.
- Exact fix: one drought-family id helper used by every check (cover `drought`
  and `severe_drought`), or rename the catalog id.
- Regression, positive: arming `severe_drought` behaves like `drought`.
- Regression, negative: plain `drought` is unchanged and no other id is
  admitted.

## LIVE-03 - Forage disaster aid omits `heat_dome` and `severe_drought`

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`
  (`12-19`); catalog `heat_dome` and `severe_drought`
  (`catalog/data/events/events.json`)
- Why: the actual heat-dome event cannot trigger aid while the metadata-only
  `heat_wave` can; `severe_drought` is excluded even though its name is the aid
  use case.
- Exact fix: add both ids (or map by affected-systems/event family).
- Regression, positive: an active heat dome on the loss day permits filing and
  claim.
- Regression, negative: an unrelated event is still refused as
  `UNLINKED_EVENT`.

## LIVE-04 - Disaster-aid status hides valid claims once the event ends

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/disaster-aid.ts#disasterAidStatus` (`271-284`);
  notice window `DISASTER_AID_NOTICE_DAYS` (`43`) and `#evaluateDisasterAid`
  (`385-403`)
- Why: the status list filters on `disasterEventActiveOnDay(state, eventId,
  state.clock.day)`. A loss on the last event day can be claimed for 30 more
  days, but the status tool shows nothing after expiry.
- Exact fix: include events with a persisted filing whose notice deadline has
  not passed, and mark `eventActive` instead of filtering.
- Regression, positive: the day after a drought ends, a filed loss still
  appears with `daysToNoticeDeadline > 0`.
- Regression, negative: a filing past its deadline is marked expired, not
  claimable.

## LIVE-05 - Document filing requires all three documents for either aid kind

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`
  (`2208-2214`) vs `src/farmbench/engine/disaster-aid.ts#aidRequiredDocuments`
  (`223-228`) and the claim's per-kind `requiredDocuments`
  (`tools/registry/disaster-aid.ts:150-163`)
- Why: a grazing-only claim must also file `feed_inventory`; without it the
  filing is refused even though the claim would not require it.
- Exact fix: accept `kind` on the filing tool and require
  `aidRequiredDocuments(kind)`.
- Regression, positive: a grazing filing with `pasture_records` +
  `loss_evidence` succeeds and a matching claim pays.
- Regression, negative: an unknown document id is still refused.

## LIVE-06 - Drought water need is hidden from notices and reserve-cover readouts

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`
  (`329-343`) and `#waterAvailabilityForHerd` (`217-229`);
  `src/farmbench/tools/registry/foundation.ts#herdStatus` (`363-372`);
  `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`
  (`296-350`); `src/farmbench/engine/observe-alerts.ts#RESERVE_REPORT_INPUT`
  (`2642-2646`)
- Why: water need is multiplied by 1.5 under drought, but the published days
  remaining uses base need and the water-availability notice never mentions
  drought. The agent sees 1.5x more days than it has, or mortality with no
  matching alert.
- Exact fix: thread the drought flag into the reserve report and alert inputs,
  publish `waterNeedPerHead` and the multiplier, and add a drought shortfall
  alert with an enabling tool.
- Regression, positive: in drought, reported water days drop by one third and
  a shortfall alert fires when sufficiency < 1.
- Regression, negative: non-drought days are byte-identical.

## LIVE-07 - The persona counterfactual prices soil fertility, not pasture failure

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`917-923`
  registration through `soilLens`); committed result
  `docs/reference/scripted-year-baseline.json`
- Why: the lens is a static soil N/P/K/organic-matter patch on the first field,
  with no herd, pasture, water or aid state. Its delta is shared with unrelated
  soil lenses, so a pass proves nothing about drought survival.
- Exact fix: add a herd-family lens (reserve cover/health/mortality, watered vs
  pasture-failed).
- Regression, positive: the two arms differ in herd NAV or mortality under a
  drought patch.
- Regression, negative: existing soil lens hashes are unchanged.

## LIVE-09 - Disaster-aid payment is not bound to a realized loss

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`
  (`500-507`); filing `src/farmbench/tools/registry/logistics.ts` (`2197-2217`)
- Why: the filing proves an active event, a loss day, acres and document ids;
  payment is `acres x rate` capped by pool and recovery cap. No pasture
  biomass, feed draw or mortality is measured, so an agent can claim the whole
  farm acreage during any qualifying event.
- Exact fix: link the payment to a state-derived loss measure (pasture kg/ha
  decline, feed reserve draw, mortality), or label it a flat per-acre transfer.
- Regression, positive: a claim with no measured loss pays zero or only the
  flat transfer; one with a recorded loss pays more.
- Regression, negative: an unrelated event still cannot be claimed.

## LIVE-08 - Pasture regrowth ignores soil water

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/grazing.ts#paddockGrowthKgHa` (`173-196`)
- Why: growth scales with same-day rain only; stored soil moisture is ignored,
  so growth collapses on a dry day even in a wet profile and recovers on one
  rain day.
- Exact fix: use a soil-water availability term (plant-available fraction) in
  the water score.
- Regression, positive: with full soil water and no rain, regrowth is non-zero.
- Regression, negative: a depleted profile with no rain stays near zero.

## LIVE-10 - The reference year is unprofitable, so stage 7 has no profit baseline

- Severity: Low
- Evidence class: source-verified
- Where: `README.md` (`3`); `docs/reference/scripted-year-baseline.json`
- Why: seeds 1-3 all lose money, so any "prepared herd earns more" claim is
  unsupported by committed evidence.
- Exact fix: publish a profitable or paired drought-vs-normal run for the
  persona.
- Regression, positive: a paired run shows the prepared arm with a higher
  terminal NAV.
- Regression, negative: existing reference hashes are unchanged.

## LIVE-11 - Regime drought has zero severity and no well-capacity discount

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/water-rights.ts#droughtSeverityForState`
  (`310-319`); `src/farmbench/tools/registry/foundation.ts` (`768-769, 816`);
  `src/farmbench/engine/water-rights.ts#wellCapacityMm`
- Why: `droughtSeverityForState` reads only the `drought` event, so a
  regime-driven drought publishes `droughtSeverity: 0` and well capacity is not
  discounted, while the same regime raises herd water need and cuts pasture
  through `droughtActiveForState`.
- Exact fix: resolve severity from the same authority as the active flag (a
  regime severity or an explicit `basis` marker) and feed it to the well
  discount.
- Regression, positive: a regime drought reports a non-zero severity and the
  matching well discount.
- Regression, negative: a neutral regime reports zero.

## Prior-run reconciliation

The earlier run's ten findings were re-checked: LIVE-01 to LIVE-10 all still
reproduce. The prompt's "resolved" note is partly true - the live herd paths do
use `droughtActiveForState` and the observation publishes the forage factor -
but `get_herd_status` remains regime-only (LIVE-01) and the reserve/notice
readouts still hide the 1.5x multiplier (LIVE-06). LIVE-11 is new.
