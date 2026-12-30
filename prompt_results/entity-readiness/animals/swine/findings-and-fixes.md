# Findings and fixes — swine

Re-derived from current source on 2026-12-28 for
`prompts/plan-prompt/animals-06-swine.md`. Evidence class is
**source-verified** for every row unless stated; no runtime probe was run.

Severity scale: **Critical** (core-loop blocker, harness fault, money mint),
**High** (advertised capability dead / materially misleading / economically
exploitable / major compliance gap), **Medium** (partial mechanic / hidden
state / material friction), **Low** (localized schema/doc/helper drift).

## Open findings

| Id | Severity | Finding | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|
| SW-02 | High | Role-scoped swine baselines are unwired. `livestockRoleForHerd`, `resolveLivestockRoleForHerd`, `housingCapForLivestockRole`, and `calibratedCullProductId` in `src/farmbench/engine/calibrated-livestock.ts:224-278` have no production callers (only `tests/`). The live tick resolves FCR via `calibratedFeedConversionRatio(herd.speciesId)` with `herd.speciesId === 'swine'` → always finisher (FCR 3, 120 d, 140 kg) even for a herd with `sowHead > 0` or nursery-weight animals. | Thread a persisted `roleId` (or derive via `livestockRoleForHerd(herd)`) into `growthRatio` in `src/farmbench/engine/livestock-tick.ts:1531`, `cohortStatus` in `src/farmbench/engine/livestock-health.ts:406`, and the cull-product outlet; keep `calibratedCullProductId` live in the sale path. | Sow herd (`sowHead > 0`) ticks at `swine_sow` FCR 6 and daysToMarket 160; nursery herd (avgWeightKg ≤ 25) at 1.8/42. | A plain `swine` finisher herd still resolves `swine_finish` (FCR 3, 140 kg) and is unchanged. |
| SW-03 | High (economic) | Finishing is structurally unprofitable. `animals.json` sets `purchase_price_cents_per_head: 30000`. A 140 kg finished hog settles at ≈17,132¢ via `send_to_processing` (pork 75¢/lb × 140 kg × 0.74 dressing × grade A) and ≈18,480¢ via live cull (`DEFAULT_CULL_PRICE_CENTS_PER_KG.swine` 165¢/kg × 0.8 condition). Neither outlet can recover the 30,000¢ purchase price, before 300 kg of feed (9,000¢). | Reconcile `purchase_price_cents_per_head` for swine (e.g. a feeder-gilt price, or a separate `purchase_price_cents_per_head` vs sow price) with the pork/cull values in `catalog/data/products/livestock.json`; or raise the seeded pork price. Do not ship a 1.75× purchase-to-gross inversion. | Cost model: 140 kg hog sale revenue ≥ purchase + feed + handling. | Guard test rejects any species whose `purchase_price_cents_per_head` exceeds its maximum grade-A outlet gross for one market animal. |
| SW-04 | Medium | Bought swine are past the finishing curve. `animals.json` sets `purchase_age_days: 180`; `SPECIES_GROWTH_CURVES.swine` reaches market at 120 days and `weightAtAgeKg('swine', 180)` ≈ 146 kg (`livestock-growth.ts:179-203`). A newly bought herd therefore starts above the 140 kg market endpoint and cannot run the advertised 120-day finishing cycle. | Either set `purchase_age_days` to a feeder-pig age (e.g. 7 kg weaning age) or mark bought swine as grow-out stock and separate the sow purchase contract. | Buy 1 swine: starting weight < 140 kg, `daysToMarket` > 0. | Buy 1 swine at 180 d: no `daysToMarket` forecast claims an impossible cycle. |
| SW-05 | Medium | Facility capacity is not consumed by the tick or welfare. `herd.facilityId` is only checked at acquisition (`buy_livestock`, `registry-livestock-sales.ts:2170-2198`) and in manure registration. `herdWelfare` (`livestock-welfare.ts:98`) and the tick (`livestock-tick.ts:260,1132`) use `HERD_HOUSING_CAPS[herd.speciesId]` (100) only; the three swine facilities' 1000/2400/3500 `design_head_capacity`, and their `au_factor`, never enter density/welfare. Facilities also carry no build/purchase cost, so `facilityId` is a free label. | Resolve the assigned facility's `design_head_capacity` into the tick density and `herdWelfare` space denominator; add a priced facility installation path (or document them as classification-only). | Buy into `facility_swine_finisher_small`: density denominator reflects facility capacity; buying the facility charges capital. | Assign an unknown facility id: `UNKNOWN_ID`; no state change. |
| SW-06 | Low | Calibrated aliases `swine_finish`, `pig`, `hog` resolve in the engine (`SPECIES_ID_ALIASES`, `calibrated-livestock.ts:139-145`) but the provider `buy_livestock` schema accepts only `ANIMAL_IDS` (`tools/livestock/livestock.ts:151-158`). An agent using the prompt-listed `swine_finish` alias gets a schema validation error. | Add alias literals to the `buy_livestock` species union and route through `normalizeLivestockSpeciesId`, keeping `swine` as the only catalog id. | `buy_livestock {species:'swine_finish'}` resolves to `swine`, cap 100. | `buy_livestock {species:'swine_piglet'}` remains rejected and cannot invent an id. |
| SW-07 | Low | Unknown `housingId` is silently ignored on purchase. `buy_livestock` looks up `state.housings` (`registry-livestock-sales.ts:2005-2011`) and only enforces capacity when found; a typo'd/nonexistent housing id still buys the herd unbound. (`facilityId` is correctly rejected with `UNKNOWN_ID`.) | Return `UNKNOWN_ID` when a non-empty `housingId` does not resolve, mirroring the `facilityId` branch. | `buy_livestock {housingId:'HSG-1'}` on a real structure binds it. | `buy_livestock {housingId:'HSG-nope'}` returns `UNKNOWN_ID` and does not charge. |
| SW-08 | Low | Swine have no proactive heat-window observation. `observe-alerts.ts` publishes forecast heat windows for layers (≈2017), feedlot (≈2049) and broilers (≈3519); no swine branch exists. A swine agent only sees the current-day `heatDanger` from `herdClimateProjection`, not a forecast warning before a hot day. | Add a swine heat-window alert (forecast tMax ≥ 32 C) naming `manage_livestock action:microclimate` (airflowHours) and `manage_livestock action:water`, using the same seeded forecast helper. | Forecast ≥32 C produces one `herd:heat_window:<id>:<day>` notice with enabling tool. | Cool forecast produces no heat alert; caller heat claims cannot trigger it. |
| SW-09 | Medium | No late-sale / overweight penalty for swine. `livestockSaleGate` sets `lateSaleFeedWaste` only for broilers (`livestock-sale-gate.ts:824`); `swineCarcassGrade` (`livestock-processing.ts:401-424`) demerits only underweight, low condition and low health, never an overweight/late hog. The "too late burns feed and risks a cull grade" intent is absent. | Extend `lateSaleFeedWaste` (or `swineCarcassGrade`) with an overweight/late tier anchored to `COHORT_MARKET_WEIGHT_KG.swine` (e.g. > 110–120% market weight → grade B/C and a feed-waste haircut). | Sell at 140 kg: grade A, full payout. | Hold a 180 kg hog: grade B/C or a late-sale discount reduces net. |
| SW-10 | Low | `CARE_TASK_SPECS` lacks swine-relevant ventilation and movement chores. The 16 care tasks (`care.ts:54-...`) cover feed/water/bedding/clean/pen_cleaning/vaccinate/deworm/foot_trim/shear/inspect/vet/dispose/milking/tank_check/breeding/pond. Ventilation is only `manage_livestock action:microclimate` and movement only `action:movement`; neither is a care chore with worker binding. | Add `ventilation` and `move_herd` care task specs (hours, cost, dutyId) and route `husbandry_task` accordingly, or document them as direct actions. | `husbandry_task {task:'ventilation'}` binds a qualified worker and stamps her care ledger. | No worker available → `PRECONDITION_FAILED` naming `hire_worker`; no hidden free credit. |
| SW-11 | Low | The swine growth curve ignores the 7 kg weaning waypoint. `weightAtAgeKg('swine', 21)` = 63.4 kg and 7 kg is reached at ≈1.45 d; the `swine_nursery` 7→25 kg/42 d baseline is never the growth authority for the `swine` herd. | Make the finisher curve start from `entryWeightKg` 25 kg with the 42-day nursery prepended (a two-stage curve), or add a `nurseryUntilDays` phase read by `weightAtAgeKg`. | Weaning eligibility/wt at 21–28 d lands near 7 kg. | A 120-day old finisher still reaches 140 kg. |
| SW-12 | Low | Colostrum state labels use cattle wording for swine (`calvesFed`, `calvesMissed`, "newborns" are piglets) — cosmetic only; the mechanism (`COLOSTRUM_WINDOW_DAYS` 2 d, `colostrumMortalityInputs`) is species-agnostic and live. | Rename the observation/label fields to species-neutral terms (kept as aliases for compatibility) and surface "piglets" for swine. | `get_herd_status` for swine names piglets. | Cattle wording unchanged for cow herds. |

## Resolved in current source (not re-opened)

- **SW-01** (ASF/PRRS standstill + 3-mile radius + 30-day trace-back): live in
  `livestock-reportable.ts`, enforced by `livestockSaleGate`'s persisted-radius
  `STANDSTILL_BLOCK` / `QUARANTINE_BLOCK`.
- **Gestation drift**: catalog `114 d gestation` matches
  `BREEDING_WINDOWS.sow.gestationDays` 114.
- **Four-part ration / omission penalty**: `SPECIES_RATIONS.swine` and
  `evaluateRation` are live and consumed by `herdDiscipline`.
- **Aged-sow cull**: `cullClassForHerd` derives `aged_sow` from persisted age.
- **Bought-in quarantine**: `quarantine_herd` (14 d default, 90 d cap) blocks
  the shared sale gate.

## Notes

- Every fix above needs a paired positive/negative regression in
  `tests/unit/entity-readiness/animals-swine.test.ts` (or the appropriate
  suite) and a fixed-seed dispatcher probe to confirm runtime.
- `src/`, `tests/`, catalogs, config and `lat.md/` were not modified by this
  audit.

