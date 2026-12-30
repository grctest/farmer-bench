# Findings and fixes — sunflower

Re-verified against the current checkout on the audit date. Static, source-first re-derivation on the current checkout. Evidence class is
**source-verified** for every finding; no runtime probe was run. Severity uses
the shared consequence contract (Critical / High / Medium / Low).

## Finding impact summary

| Id | Severity | File / symbol | Persisted before → after | Ledger / NAV effect |
|---|---|---|---|---|
| F1 | High | `crop-completion-harvest.ts#harvestPollinationValueFactor` | `stand.qualityHistory` flowering factor → lot `valueCents` from harvest-day apiary/weather | raises/lowers lot book value and NAV at sale; no ledger cash |
| F2 | Medium | `phenology.ts#advanceStandDayWithClimate`; `crop-completion-harvest.ts` `settledValueFactor` | daily `pollinationFactor` → biological yield and lot value both scaled | inventory value / NAV double-counts boost |
| F3 | Medium | `field-history.ts#UNHARVESTED_HISTORY_MARKERS` | no sunflower history marker → no marker | next-season fitness (no direct ledger) |
| F4 | Medium | `timing-curves.ts#REPLANT_TRIGGERS` | thin stand → `replantRecommended: false` | missed avoided loss; replant seed/fuel not posted |
| F5 | Medium | `tools/harvest-gates.ts#harvestWindowBlock` | mature stand → no refusal/deadline alert | late shatter/bird loss priced only on eventual harvest |
| F6 | Medium | `crop-zones.ts#cropWeatherStress` | prior `dry_bean` history → not counted in `inoculum` | reduced disease penalty (no direct ledger) |
| F7 | Medium | `elevator.ts#assertLotSaleable` | 20% lb sunflower lot → `null` gate on direct/specialty | wet lot pays without drying/refusal |
| F8 | Low | `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` | `CROP_SPRAY_WINDOWS.dry_bean` → used for sunflower | latent: window change would mis-price protection |
| F9 | Low | `crop-quality.ts#harvestQualityOverlay` | oilseed record returned → Sclerotinia branch unreachable | latent double/ignored grade effect |
| F10 | Low | `observe-alerts.ts` `sprayWindowPressure` | `infectionPressure` → raw for sunflower | warning divergence; no ledger |
| F11 | Low | `market-system.ts` `WET_HOLDING_LIMIT` | raw notice no tool → observation adds `manage_storage` | advisory only; no ledger |

## Resolved since prior audit

The previous audit in this folder recorded F1–F11 plus historical
entity-readiness findings SF-01..SF-14 (in
`tests/unit/entity-readiness/crops-sunflower.test.ts`). Those are
**historical** leads, not current proof; the table below records whether each
is still open on the current checkout. SF-01..SF-14 statuses are re-read from
current source symbols (no runtime re-probe).

| Old finding | Implementing symbol (current source) | Status |
|---|---|---|
| SF-01 pounds storage/spoilage | `drying.ts#grainNightShrinkLoss`, `#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`, `storage.ts` store_grain oilseed conversion | Resolved in source (historical) — still open: F7 (`assertLotSaleable` lb moisture gate) |
| SF-02 elevator moisture gate/drying fee | `markets-tool-sell-spot.ts:480-585` (oilseed-aware 15% gate, drying fee/shrink) | Resolved for `sell_spot`; still open for other `assertLotSaleable` callers (F7) |
| SF-03 oilseed silo-heating | `storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS`, `market-system.ts:694-722` | Resolved in source (historical) |
| SF-04 sunflower oil programme | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS.sunflower_oil` (120 c/bu ÷ 30) | Resolved in source (historical) |
| SF-05 28–32 lb/bu test weight | `crop-quality.ts#grainTestWeightBand` oilseed branch | Resolved in source (historical) |
| SF-06 flowering heat | `timing-curves.ts#FLOWERING_HEAT_RULES.sunflower`, `crop-zones.ts#floweringHeatGroup` | Resolved in source (historical) |
| SF-07 pollination status | `observe-views.ts` pollination/pollinationPlan, `bees.ts#pollinationSensitivity` | Resolved in source; still open: F1 (harvest-day recompute), F4 (replant trigger) |
| SF-08 shared Sclerotinia host | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `#rotationPathogenPressure` | Partially resolved; still open: F6 (in-season inoculum ignores host group) |
| SF-09 catalog flag authority | `pollination-crops.ts#CROP_POLLINATION` / `#POLLINATION_EFFECT_SENSITIVITY` | Resolved in source |
| SF-10 prevented planting | `calibrated-finance.ts#RMA_CROP_PROFILES`, `insurance-engine.ts` | Resolved in source |
| SF-11 sunflower varieties | `varieties.ts` sunflower rows | Resolved in source |
| SF-12 combine dockage basis | `crop-completion-harvest.ts:1119-1136` (÷ 30) | Resolved in source |
| SF-13 co-op channel | `markets.json` `coop_contract.crop_ids` includes sunflower | Resolved in source |
| SF-14 stone dockage sensitivity | `soil-grading.ts#stoneDockageSensitivityForCrop` | Resolved in source |

No prior finding was confirmed resolved by a new runtime probe.

### Status of the previous audit's F1–F11 on the current checkout

| Previous finding | Current status |
|---|---|
| F1 harvest pollination recomputed | **Still open** — `harvestPollinationValueFactor` reads harvest-day apiary/weather (`crop-completion-harvest.ts`). |
| F2 pollination double-applied | **Still open** — growth factor in `phenology.ts` plus harvest `settledValueFactor` (`crop-completion-harvest.ts`). |
| F3 no unharvested carry-over marker | **Still open** — `UNHARVESTED_HISTORY_MARKERS` has only pumpkin and dry_bean. |
| F4 missing replant trigger | **Still open** — `REPLANT_TRIGGERS` omits sunflower. |
| F5 no hard harvest-window gate/alert | **Still open** — `harvestWindowBlock` excludes sunflower. |
| F6 in-season inoculum ignores dry_bean | **Still open** — `cropWeatherStress` counts same `cropId` only. |
| F7 `assertLotSaleable` bushel-only gate | **Still open** — returns `null` when `lot.unit !== 'bu'`. |
| F8 sclerotinia settlement hard-codes dry_bean window | **Still open** — `CROP_SPRAY_WINDOWS.dry_bean` used for sunflower. |
| F9 oilseed overlay early return shadows Sclerotinia | **Still open** — oilseed branch returns before the Sclerotinia branch. |
| F10 spray-window alert uses raw pressure | **Still open** — `cropSprayWindowAlert` for sunflower reads `stand.infectionPressure`. |
| F11 `WET_HOLDING_LIMIT` raw notice lacks enablingTool | **Resolved at observation** — `NOTICE_TOOL_BY_CODE` maps it to `manage_storage` and `observe-views.ts` projects it; raw notice still omits the field (residual cosmetic, F11 above). |

---

## F1 — Harvest pollination is recomputed from harvest-day apiary and weather (High)

**Evidence:** source-verified.

- `crop-completion-harvest.ts#harvestPollinationValueFactor` (lines 224-257)
  reads `activePollinationContractColonyIds`, `effectiveHives`, `rentedHivesForField`
  and the `weather` passed by `applyHarvestCompletion`; the call at lines
  1394-1414 supplies `weatherForField` for the **harvest-day** clock.
- The flowering-stage tick (`agronomy.ts:1434-1446`) used the flowering-day
  weather and apiary, and persisted the daily factor in `stand.qualityHistory`.
  The harvest path ignores that persisted record.
- `applyHarvestCompletion` multiplies `settledValueFactor` by
  `harvestPollination` (line 1462).

**Consequence:** placing hives after flowering and before harvest raises the
lot price (up to `1.075`) even though pollination never occurred; weather on
the harvest day can override a poor flowering-day flight window. This is a
bypass of the "no free pollination" contract and a mismatch with the audit
prompt's "same truth at 25¢/lb".

**Fix:**
1. Persist a stand-level flowering pollination summary (e.g. mean of
   `qualityHistory[].pollinationFactor` during `stage === 'flowering'`).
2. In `harvestPollinationValueFactor`, derive the value factor from that
   persisted flowering-period mean (falling back to 1 if the stand never
   flowered), not from `effectiveHives`/`weather` at the harvest clock.
3. Keep the existing flowering-stage tick as the single writer; do not call
   `canonicalPollinationFactor` again at harvest for the current state.

**Paired regressions:**
- **Positive:** plant sunflower, no hives at flowering, harvest after adding a
  full apiary → `harvestPollinationValueFactor` returns the persisted 0.925,
  lot `valueCents` is the no-hive quote, no NAV jump. **Negative:** add hives
  during flowering and keep them → the persisted mean is 1.075 and the price
  reflects it; removing them at harvest does not lower the price.
- **Positive (negative case):** harvest-day rain with a good flowering window
  does not reduce pollination value; **negative:** flowering-day rain with
  dry harvest still does.

---

## F2 — Pollination is applied twice: flowering growth and harvest price (Medium)

**Evidence:** source-verified.

- `phenology.ts#advanceStandDayWithClimate` multiplies daily growth by
  `record.pollinationFactor` (lines 874 / ~843-844) and records it in
  `qualityHistory`.
- `crop-completion-harvest.ts:1462` multiplies `settledValueFactor` by
  `harvestPollination` again.

**Consequence:** the realised economic effect of `fs25_boosted` is
`(1 + w·(p−1)) · p` rather than `p`, where `w` is the flowering share of total
GDD, so a full hive can produce more than the published ±7.5% band (and
no-hive loses more). This is inside the source arithmetic; no runtime claim.

**Fix:** choose one authority. Either (a) drop the `pollinationFactor` term
from the biological-yield accumulation and keep only the harvest value factor,
or (b) keep the yield accumulation and set the harvest multiplier to 1. If
both channels are intended, fold them into one combined factor with a single
documented clamp.

**Paired regressions:**
- **Positive:** with `p = 1.075`, harvested lot value factor equals 1.075
  (not ~1.10) and `biologicalYieldPerAcre` does not double the boost.
- **Negative:** with `p = 0.925`, the combined loss matches the reported
  `shortfallPct` within one rounding cent.

---

## F3 — Sunflower has no unharvested carry-over marker (Medium)

**Evidence:** source-verified.

`field-history.ts#UNHARVESTED_HISTORY_MARKERS` contains only `pumpkin` and
`dry_bean` (lines 712-717). `hasUnharvestedHistoryMarker`,
`withUnharvestedCarryoverMarker` and `unharvestedCarryoverFitnessFactor` are
therefore no-ops for sunflower; `observe-alerts.ts:1409-1420` only names
pumpkin/dry_bean. An unharvested sunflower stand at day 365 gets no
`field:unharvested:*` alert and no next-season fitness penalty. (The stand
itself does persist, and standing shatter eventually zeroes a late harvest, so
no phantom pounds were found — only the missing marker.)

**Fix:**
1. Add `sunflower: 'unharvested_sunflower'` to `UNHARVESTED_HISTORY_MARKERS`.
2. Extend the alert mapping in `observe-alerts.ts` to name sunflower.
3. It automatically flows through `unharvestedCarryoverFitnessFactor` (host
   group `sclerotinia`), applying the 6% marker penalty to the next host crop.

**Paired regressions:**
- **Positive:** leave a mature sunflower standing at day 365 → next `get_observation`
  includes `field:unharvested:<field>:sunflower`, `get_field_status` shows the
  carry marker, and a next-year dry_bean/sunflower `plant_field` reports the
  fitness factor below 1.
- **Negative:** harvest the sunflower in-year → no marker, fitness factor 1.

---

## F4 — Sunflower missing from `REPLANT_TRIGGERS` (Medium)

**Evidence:** source-verified.

`timing-curves.ts#REPLANT_TRIGGERS` (lines 484-541) omits sunflower, so
`hasReplantTriggerForCrop('sunflower') === false`. `cropWeatherStress`
(`crop-zones.ts:2051-2057`) never sets `replantRecommended` for sunflower, and
`get_replant_advice` (`observability.ts:2918-2962`) returns
`replantRecommended: false` even when emerged plants are far below target.

**Fix:** add a sunflower trigger, e.g.
`thresholdPlantsPerAcre: round(22000 * 0.9 * 0.65) = 12,870`,
`targetPlantsPerAcre: 19,800`, `deadlineDay: 106` (run-day of the June 15 final
planting day), keeping the threshold below the target and leaving room for a
replant before the catalog end.

**Paired regressions:**
- **Positive:** a sunflower stand with crusted emergence below 12,870 plants/ac
  and day ≤ 106 sets `replantRecommended: true`, `get_replant_advice` returns
  `replantFeasible: true`, and `plant_field replant:true` is accepted with the
  REPLANT previous-stand cost.
- **Negative:** a healthy 18,000 plants/ac stand or a date past the deadline
  keeps `replantRecommended: false`.

---

## F5 — No hard sunflower harvest-window gate or deadline alert (Medium)

**Evidence:** source-verified.

`harvest-gates.ts#harvestWindowBlock` (lines 53-77) refuses only outside the
window for `dry_bean`, `sugar_beet`, or `year_offset >= 1`. Sunflower has a
`date_range` window Oct 1–Nov 10 with `year_offset: 0`, so harvesting after
Nov 10 succeeds with only the `outside_catalog_window` warning; there is no
`harvest_window` observation deadline (only the static `harvestWindow` object
in `get_field_status`).

**Fix:** either (a) add a sunflower deadline to `work-order-planning.ts` /
`observe-alerts.ts` with `enablingTool: harvest_field`, or (b) include
sunflower in `harvestWindowBlock` with a staged implementation that preserves
the documented late-harvest shatter/bird path while disclosing the refusal.

**Paired regressions:**
- **Positive:** on Nov 11, `get_observation` (or `get_upcoming_obligations`)
  publishes a sunflower harvest deadline with `enablingTool: harvest_field`;
  `harvest_field` on Nov 12 is either refused with `OUTSIDE_HARVEST_WINDOW` or
  records the documented late-harvest path.
- **Negative:** on Oct 15 no deadline alert appears and harvest proceeds.

---

## F6 — Shared Sclerotinia inoculum ignores a preceding dry_bean in-season (Medium)

**Evidence:** source-verified.

`crop-zones.ts#cropWeatherStress` (lines 2088-2096) computes
`inoculum: min(1, history.filter(r => r.cropId === stand.cropId).length / 3)`.
It does not use `ROTATION_PATHOGEN_HOST_GROUPS`, unlike
`crop-quality.ts#rotationPathogenPressure` and `#diseaseIntervalInoculum`.
So a preceding dry_bean raises only the 8% management-quality rotation penalty,
not the in-season `infectionPressure` that feeds
`sclerotiniaDiseasePressure` → `sclerotiniaHarvestSettlement` → head-rot alert.

**Fix:** compute the inoculum with the shared host group:
`history.filter(r => r.cropId === stand.cropId || (ROTATION_PATHOGEN_HOST_GROUPS[r.cropId] ?? r.cropId) === ROTATION_PATHOGEN_HOST_GROUPS[stand.cropId]).length / 3`
(clamped 0..1).

**Paired regressions:**
- **Positive:** dry_bean → sunflower field with identical weather yields a
  higher `stand.infectionPressure` than a fallow → sunflower field, raising
  `sclerotiniaDiseasePressure` and the `crop:head_rot` severity.
- **Negative:** an unrelated previous crop (e.g. soybean) leaves inoculum at 0.

---

## F7 — `assertLotSaleable` severe-moisture gate is bushel-only (Medium)

**Evidence:** source-verified.

`elevator.ts#assertLotSaleable` (lines 428-436) returns `null` when
`lot.unit !== 'bu'`. Sunflower lots are `lb`, so the shared severe-moisture gate
is skipped on `sell_direct` (`market-channels.ts:865`) and
`settle_specialty_contract` (`markets-specialty.ts:949`). `settle_elevator` is
bushel-only anyway (`haul_load` requires `lot.unit === 'bu'`,
`logistics.ts:1038-1045`), so the gap is specific to the direct and specialty
outlets. A 20% sunflower lot is not refused there (though the
generic `high moisture` 0.12 haircut still applies).

**Fix:** mirror the oilseed-aware conversion used by `sell_spot`
(`oilseedLbPerBushel`, `handling_class === 'oilseed'`):
`cropId`, `handling_class`, and the catalog `elevator_severe_moisture_pct`
should be considered for `lot.unit === 'lb'` with an oilseed profile, with the
refusal pointing at `manage_storage` / `dry_batch`.

**Paired regressions:**
- **Positive:** a 20% lb sunflower lot on `sell_direct` returns
  `ELEVATOR_REJECTED` with `enablingTool: manage_storage`, `action: dry_batch`.
- **Negative:** an 8% lb sunflower lot sells at the channel price with
  `dryingFeeCents: 0`; a 12% lot is priced with `high moisture` grade and a
  real drying/shrink adjustment.

---

## F8 — `sclerotiniaHarvestSettlement` hard-codes the dry-bean spray window (Low)

**Evidence:** source-verified.

`crop-completion-harvest.ts:333` reads `const sclerotiniaWindow =
CROP_SPRAY_WINDOWS.dry_bean` even when `input.cropId === 'sunflower'`.
`pests.ts` already publishes `CROP_SPRAY_WINDOWS.sunflower` (lines 1380-1388)
with the same offsets today, so behaviour is currently equal but diverges if
either window changes.

**Fix:** `const sclerotiniaWindow = CROP_SPRAY_WINDOWS[input.cropId];` and use
its `startsBeforeFloweringDays` / `endsAfterFloweringDays`.

**Paired regressions:**
- **Positive:** edit only `CROP_SPRAY_WINDOWS.sunflower` offsets and a
  sunflower spray just outside the new window loses its protectant credit.
- **Negative:** a dry_bean spray keeps its own window.

---

## F9 — Oilseed early-return shadows the Sclerotinia overlay branch (Low)

**Evidence:** source-verified.

`crop-quality.ts#harvestQualityOverlay` returns the oilseed storage record at
lines 1115-1152, before the `(dry_bean || sunflower) && sclerotiniaPressure`
branch at 1209-1224. Any future caller that passes `sclerotiniaPressure` for
sunflower will have it ignored. Current harvest completion does not pass it
(the separate `sclerotiniaHarvestSettlement` owns the effect), so there is no
current double-count.

**Fix:** move the Sclerotinia timing computation before the oilseed return and
merge both `valueFactor`/`grade` and `quality` into one oilseed+sclerotinia
result (or document the branch as dry-bean-only and remove the sunflower
clause).

**Paired regressions:**
- **Positive:** a sunflower lot with `sclerotiniaPressure = 0.5` and no
  protectant receives the `US No. 2` / 0.85 factor while keeping its oilseed
  storage record.
- **Negative:** a healthy sunflower lot keeps the unmodified oilseed record.

---

## F10 — Spray-window alert uses raw infection pressure for sunflower (Low)

**Evidence:** source-verified.

`observe-alerts.ts:1690-1697` sets `sprayWindowPressure` to
`sclerotiniaDiseasePressure(...)` only for `dry_bean`, otherwise raw
`stand.infectionPressure`. The head-rot alert above it (1669) uses the
wetness-adjusted Sclerotinia pressure. Two alerts on the same field can
therefore disagree.

**Fix:** use `sclerotiniaDiseasePressure` whenever
`sclerotiniaAffectsCrop(stand.cropId)` (which already covers sunflower).

**Paired regressions:**
- **Positive:** dry leaf-wetness hours with moderate infection pressure make
  the window alert match the head-rot alert.
- **Negative:** dry_bean behaviour is bit-identical.

---

## F11 — `WET_HOLDING_LIMIT` raw notice carries no `enablingTool` (Low, resolved at observation)

**Evidence:** source-verified.

`market-system.ts` (`WET_HOLDING_LIMIT` notice push, around line 563) creates a
`NoticeState` with `code: 'WET_HOLDING_LIMIT'` and no `enablingTool` field.
At the observation boundary this is resolved: `observe-alerts.ts`
`NOTICE_TOOL_BY_CODE.WET_HOLDING_LIMIT` is `'manage_storage'`, and
`observe-views.ts` maps every notice through `noticeEnablingTool(notice)` so the
projected observation alert does carry `enablingTool: 'manage_storage'`.

**Residual:** the raw persisted notice still lacks the field, so a consumer
reading `state.notices` directly (rather than the observation view) sees no
enabling tool. This is cosmetic only; every observation path resolves it.

**Fix (if the raw state should also carry it):** add
`enablingTool: 'manage_storage'` to the `WET_HOLDING_LIMIT` notice push in
`market-system.ts`, keeping `NOTICE_TOOL_BY_CODE` as the validation authority.

**Paired regressions:**
- **Positive:** a wet sunflower lot reaching its wet-holding limit yields an
  observation notice whose `enablingTool` is `manage_storage` and resolves in
  the registry.
- **Negative:** dry lots emit no notice.
