# Findings and fixes — livestock-cold-winter-ration farmer

Original source-verified audit of the current tree (no live model provider). Read-only Node probes confirmed cold/wind-chill threshold reachability, the 447-entry tool registry, generated schema keys and the committed reference-year profits.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| W-01 | High | No winter-preparation NAV counterfactual or driver; seed 1 remains unprofitable. | 7 |
| W-02 | Medium-High | Ruminant bedding shortfall has no health consequence (penalty is poultry-only). | 4 |
| W-03 | Medium-High | `silageQuality` reaches only the read tool, not the live winter tick. | 2 |
| W-04 | Medium | Housing/water "heated" seams still disagree; `move_herd {heated}` changes shelter only. | 3 |
| W-05 | Medium | `reserveCoverageDaysForHerd` is dead; no `FEED_COVER_LOW` alert or mortality causes. | 6 |
| W-06 | Medium | Head loss does not re-price `herd.valueCents` in the livestock NAV bucket. | 7 |
| W-07 | Low | Deep-cold thermal-mortality bands (≤−15/−20 °C) are unreachable on published seeds. | 6 |
| W-08 | Low | `COLD_STRESS_DANGER` is Night-only and has no enabling tool. | 1, 5 |

## W-01 — High — no winter profit counterfactual

- **Evidence:** `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no winter lens; `LifecycleDriverId` (`lifecycle-drivers.ts:48-70`) has no winter driver. `docs/reference/scripted-year-baseline.json:14-45`: seed 1 −470,673, seeds 2/3 profitable.
- **Why it blocks:** the persona must turn a profit through winter prep, but no published comparison shows housed/uplifted/bedded stock beating neglected stock.
- **Fix:** add a `winter_readiness` lens and paired drivers with a `DRIVER_BAND` asserting careful NAV > control on seeds 1–3.

## W-02 — Medium-High — ruminant bedding shortfall is cosmetic

- **Evidence:** `livestock.ts:363-433` debits bedding for every herd and raises `BEDDING_SHORT`; `livestock-tick.ts#adjustedHealthPct` applies the penalty only when `speciesId === 'layer' || 'broiler'` (`:288-292`).
- **Why it blocks:** buying extra straw for cattle/sheep changes cost but not survival or condition, so the persona's bedding edge is unrealised.
- **Fix:** apply a species-scaled bedding-short health penalty to ruminants too, or delete the claim that winter bedding affects all herds.

## W-03 — Medium-High — silage quality is read-only

- **Evidence:** `winterRationForHousing` accepts `silageQuality` and `silageNeedAdjustment` scales kilograms (`grazing.ts:458-500`, `livestock-ration.ts:898-910`), but the Night tick call `livestock-tick.ts:778-783` omits it; only `get_winter_ration` (`field-work.ts:1281-1292`) supplies it.
- **Why it blocks:** poor silage cannot raise real winter demand; the agent can measure but not settle the effect.
- **Fix:** derive quality from the active silage lot in the tick and assert a seeded demand increase at low quality.

## W-04 — Medium — heated seams disagree

- **Evidence:** `winterRationForHousing` sets `heated = housing === 'confined'` (`grazing.ts:469`); drinkable water uses `waterQuality.heated || heatedTroughs.includes(id)` (`livestock-tick-helpers.ts:195-204`); `move_herd` passes `input.heated` only into `herdHousingSeams` (`tools/registry/housing.ts:291-316`, `housing.ts:53-65`).
- **Why it blocks:** a barn move (or `heated:true`) does not heat drinking water, so two of the persona's levers silently diverge.
- **Fix:** add `effectiveWaterHeated(herd, housing, waterOps)` used by both paths and write it on `move_herd`.

## W-05 — Medium — dead cover helper / no cover alert

- **Evidence:** `reserveCoverageDaysForHerd` (`livestock-reserves.ts:286-291`) has zero callers; `dailyMortality` carries no cause field; `observe-alerts.ts` has no cover alert.
- **Why it blocks:** the agent cannot ask “how many days of feed at the cold-uplifted rate?” through a live path, nor get a warning before the bunk empties.
- **Fix:** call the helper in the Night tick, post `FEED_COVER_LOW` with `enablingTool:'manage_livestock'`, and attach `causes` to mortality notices.

## W-06 — Medium — head loss not priced into NAV

- **Evidence:** `scoring.ts:392-393` sums `herd.valueCents`; no head-scaling write in `livestock.ts`/`livestock-tick.ts`; head lines redistribute the same total (`zone-observability.ts:302-357`).
- **Why it blocks:** preventing winter deaths does not lift the livestock NAV bucket directly.
- **Fix:** scale value by `head/priorHead` in `updateLivestock` and add an invariant.

## W-07 — Low — deep-cold bands unreachable

- **Evidence:** `thermalBandsForDay` cold legs trigger at tMin ≤−15/−20 °C (`livestock-ration.ts:805-809`); probe min tMin was −10.4/−11.3/−9.5 °C on seeds 1/2/3.
- **Why it blocks:** the published deep-cold mortality term can never fire in the persona's one-year standard run.
- **Fix:** lower the bands to the shipped tMin range or gate them explicitly to persisted multi-year regimes.

## W-08 — Low — cold-danger notice is late

- **Evidence:** `COLD_STRESS_DANGER` is pushed only under `if (night)` (`livestock-tick.ts:215-224`); no cold alert in `observe-alerts.ts:921-979`.
- **Fix:** add a phase-agnostic alert with `enablingTool:'move_herd'`.

## Resolved since the prior audit

- **Wind-chill dead/miscalibrated (old F-01):** NWS formula + −12 °C threshold, live in tick and observation (`livestock-depth.ts:267-283`, `livestock-tick.ts:177-196`).
- **Winter bedding dead (old F-02):** 1.5× peak consumed for every herd (`livestock.ts:363-433`).
- **Mortality/cover helpers dead (old F-03):** `dailyMortality` now called in `livestock-tick-helpers.ts:416-443`; residual cover-helper gap is W-05.
- **Housing seams disconnected (old F-04):** `move_herd` writes housing/shelter together via `herdHousingSeams`; residual heated-water split is W-04.
- **Shelter schema/discovery (old F-06):** `shelterKind` present in generated schema; description still omits `shelter` (shared cross-cutting finding).
- **No winter planning tool (old F-08):** `get_winter_ration` now exists with enabling tools.
- **No profitable seed (old F-09):** seeds 2–3 profitable; residual counterfactual gap is W-01.

## Recommended fix order

1. W-01 — add the winter counterfactual/driver and publish the band.
2. W-02 + W-03 — make bedding shortage and poor silage consequential in the live tick.
3. W-04 + W-06 — unify heater semantics and price head loss into NAV.
4. W-05 + W-08 — make cover/cold warnings live and actionable.
5. W-07 — recalibrate or document the deep-cold bands.
