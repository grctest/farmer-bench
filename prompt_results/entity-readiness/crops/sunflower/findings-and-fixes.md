# Findings and fixes — `sunflower`

Source-first findings derived from current `src/`; prior audits were not used
to establish status. Every finding is labelled with its evidence class.
Severity: Critical = core-loop blocker/state corruption/money mint;
High = advertised capability dead, materially misleading, economically
exploitable or major compliance gap; Medium = partial mechanic, hidden state or
material agent friction; Low = localized schema/document/helper drift.

Runtime dispatcher probes were **not** authorized; all findings are
**source-verified** unless marked committed-artifact/historical, and no
runtime success is claimed.

---

## SF-01 — Critical: no post-harvest storage or rot loop for a pounds-denominated oilseed lot

**Evidence class:** source-verified.

**Reality.** Harvest mints sunflower lots with `unit='lb'`
(`src/farmbench/engine/crop-completion.ts:658-661,1163`). Every storage/Night
path is unit-gated to bushels or root-weight units:
`tools/registry/storage.ts:1085-1099` refuses non-`bu` lots (`NON_GRAIN_STORAGE_PROFILE`);
`engine/market-system.ts:293-298` returns non-`bu`/non-root lots unchanged, so
`grainNightShrinkLoss`, `binMixingSpoilageShare`, `grainGradeAfterAging` and the
`SILO_HEATING` notice never run; `engine/crop-quality.ts:471-480`
`advanceStoredCropQuality` requires a `storageQuality` record that harvest never
stamps — `drying.ts:606` `wetHoldingClockAtHarvest` is called only from
`store_root_crop` (`storage.ts:1288,1330`). Result: oilseed self-heating, wet
holding, bin prep 0.6/0.45/1.0, spoilage-to-grade and spoilage-to-price are all
dead for `sunflower`, and the lot is sold at full quantity/value/grade.

**Fix.** Add a pounds-aware oilseed storage seam: in
`tools/registry/storage.ts#store_grain` accept `unit:'lb'` for oilseed profiles
and convert lot lb↔bu capacity with the 28–32 lb/bu catalog basis; stamp
`wetHoldingHours`/`wetHoldingLimitHours` via `drying.ts#wetHoldingClockAtHarvest`
and a `storageQuality` record in `engine/crop-completion.ts#applyCropWorkOrderCompletion`
for oilseed harvest; extend `engine/market-system.ts:294` and
`engine/crop-quality.ts#advanceStoredCropQuality` to shrink/grade lb lots using
the same single-writer helpers.

**Positive regression.** Plant→harvest sunflower at ~20% moisture, `store_grain`
into a prepped bin, advance 3–5 nights: lot quantity and `valueCents` fall,
grade moves toward `sample` via `grainGradeAfterStorageDays`, and
`settledLotPriceCents` pays less than a dry stored control lot.

**Negative regression.** A dry 8–10% lot in a fresh baited bin must lose
materially less than an unprepped warm wet lot; a lot with no storage record
must remain bit-identical across nights (no phantom shrink).

---

## SF-02 — High: 15% severe-moisture gate, drying fee and scale shrink skip sunflower lots

**Evidence class:** source-verified.

**Reality.** `tools/registry/markets-tool-sell-spot.ts:304-327` enforces the
oilseed `elevator_severe_moisture_pct` (15%) only when `lot.unit === 'bu'`;
`:328-341` reports drying `not_applicable` for non-`bu`; `:356-376` skips
`elevatorScaleShrink`. `harvest.ts:136` `moistureDiscountCents` and `:91`
`drydownMoisture` reach only the preview path (`moistureSettlementPreview`,
`:528-545` → `observe-views.ts:400`), never cash. A wet sunflower lot can be
sold at full price with no rejection or dockage.

**Fix.** Generalize the unit gates in `markets-tool-sell-spot.ts:306,331,358`
from `lot.unit === 'bu'` to "grain-or-oilseed lot" (accept `'lb'`), and apply
the oilseed 15% gate / drying / shrink with lb-aware quantity math (use the
28–32 lb/bu basis for per-bushel fee rates).

**Positive regression.** A 20%-moisture sunflower lot is rejected with
`ELEVATOR_REJECTED` + `enablingTool:'manage_storage'`; after drying to ≤10% it
sells, with scale shrink and drying fee reducing cash versus a dry control.

**Negative regression.** An 8%-moisture lot pays no drying fee and no shrink;
rejection is non-destructive (inventory unchanged).

---

## SF-03 — High: self-heating is a generic predicate with no oilseed-specific path and no event caller

**Evidence class:** source-verified.

**Reality.** `engine/storage-logistics.ts:441-456` `siloHeatingRisk` is a pure
>20% moisture / >20 °C / >24 h predicate with no oilseed parameter;
`SILO_HEATING_EVENT_PROPOSAL` (`:488-523`) is explicitly an unimplemented
proposal with no caller. The Night notice at `engine/market-system.ts:334-349`
only fires for `wetBin` lots, which sunflower can never be (SF-01). The
catalog handling note about oilseed self-heating
(`catalog/data/grain-handling.json:245`) is text only.

**Fix.** Give `siloHeatingRisk`/`siloHeatingRiskLots` an oilseed multiplier or
earlier threshold driven by `handling_class === 'oilseed'`, wire the lot scan
into `engine/market-system.ts` Night for lb lots (SF-01), and either implement
the `silo_heating` event or delete the proposal constant so the notice and any
event cannot disagree.

**Positive regression.** A damp oilseed lot crosses the self-heating gate
sooner than a damp grain lot and books a `SILO_HEATING` notice whose enabling
tool is a real `manage_storage` action that reduces realized loss.

**Negative regression.** A dry lot or a cool bin produces no heating notice;
with no at-risk lot the event roll never fires.

---

## SF-04 — High: no sunflower specialty-oil contract in `SPECIALTY_PROGRAMME_TERMS`

**Evidence class:** source-verified.

**Reality.** `engine/specialty-contracts.ts:584-693` lists ip_corn,
ip_soybean, malting_barley, high_oleic_soybean and ethanol_processor only. No
oilseed programme, approved SKU, oil/FFA gate, delivery window or premium
spread exists. `tools/registry/markets-specialty.ts:353` `sign_specialty_contract`
derives `programmeId` from that table and `:716` `get_specialty_terms` lists
only its rows, so a sunflower agent cannot sign, document, sample or settle a
specialty oil contract. `engine/crop-quality.ts:675` `specialtyCropEconomicsBand`
has no live caller. Additionally `CONTRACT_GATED_CROPS`
(`timing-curves.ts:798-802`) excludes sunflower, so
`contractSettlementMode` always returns `'contract'` and the 0.8 fallback never
applies.

**Fix.** Add a `sunflower_oil` row to `SPECIALTY_PROGRAMME_TERMS` with
`approvedSkuIds:['seed-sunflower']`, oil/FFA and identity documents, a
provisional premium and delivery day; add sunflower to `CONTRACT_GATED_CROPS`
so an unsigned programme falls back at `CONTRACT_FALLBACK_FACTOR`; ensure the
per-bushel premium field is converted for lb lots at settlement in
`markets-specialty.ts` and wire `specialtyCropEconomicsBand` into the quote.

**Positive regression.** An in-spec identity-preserved sunflower lot signs the
programme, passes `specialtyIdentityGates`, and settles above the spot control;
an off-type or uncleaned lot fails the gates and settles at the 0.8 fallback.

**Negative regression.** A caller-supplied `programmeId` not in the table is
ignored and rejected (`get_specialty_terms` lists valid ids); no premium is
paid without persisted gate evidence.

---

## SF-05 — High: oilseed 28–32 lb/bu test-weight profile ignored at grading

**Evidence class:** source-verified.

**Reality.** `catalog/data/grain-handling.json:226-245` publishes sunflower
`handling_class:'oilseed'`, `test_weight_lb_per_bu:{min:28,max:32}`. But
`engine/crop-quality.ts:864-882` `grainTestWeightBand` finds only
`handling_class === 'grain'` profiles and falls back to
`FALLBACK_GRAIN_TEST_WEIGHT_LB = 56` (`:850`). `crop-completion.ts:1151` calls it
unconditionally, so the lot carries ~54–60 lb/bu test weight and
`harvest.ts:115-133` `harvestGrade` uses a 54 lb/bu minimum. The 28–32 basis is
never used, and a low-test-weight oilseed lot is misgraded upward.

**Fix.** In `crop-quality.ts#grainTestWeightBand`, accept `grain` **or**
`oilseed` handling classes (and keep a separate root path); in `harvest.ts#harvestGrade`
take the profile's `minTestWeightLbPerBu` for oilseeds so `light test weight`
is reachable.

**Positive regression.** A low-quality sunflower stand produces a lot with
test weight near 28–32 lb/bu and receives `light test weight` (or equivalent)
grade with a lower settled cash than a high-quality control at the same
moisture.

**Negative regression.** Grain crops keep their existing 54/56-band behavior
bit-identically; no exception is thrown for other handling classes.

---

## SF-06 — High: calibrated flowering-heat loss never applies to sunflower

**Evidence class:** source-verified.

**Reality.** `engine/crop-zones.ts:1192-1215` `floweringHeatGroup` maps only
corn/corn_early, soybean and small grains to `FLOWERING_HEAT_RULES`
(`timing-curves.ts:451-473`); it returns `undefined` for sunflower. The live
caller at `agronomy.ts:1115-1132` therefore skips
`floweringHeatYieldFactor` for sunflower even when `floweringHotDays` accumulates
and is published by `get_field_status` (`observability.ts:302`). Despite the
38 °C GDD ceiling, the advertised flowering-heat yield loss is dead.

**Fix.** Add a sunflower/oilseed entry to `FLOWERING_HEAT_RULES` (a provisional
threshold/loss band with source register) and map `sunflower` in
`crop-zones.ts#floweringHeatGroup` to it.

**Positive regression.** A sunflower stand held at hot flowering temperatures
accrues `floweringHotDays` and settles at a lower yield/lot value than a
cool-flowering control at the same seed and planting date.

**Negative regression.** Non-oilseed crops keep their current heat bands; a
cool flowering window leaves the heat factor neutral.

---

## SF-07 — Medium: pollination status and hive enabling tool not observable

**Evidence class:** source-verified.

**Reality.** `tools/registry/observability.ts:774-879` `get_crop_guide` is a
generic bulletin with stages and GDD target; it does not expose sunflower's
window, 2,200 lb/ac yield, 25¢/lb price or `fs25_boosted` flag.
`get_field_status` publishes `predictedFloweringDay` (`:303`) but no
pollination factor/status. `engine/observe.ts#buildObservation` has no
pollination view (only `predictedFloweringDay` at `:560`). The live boost
(stages 4/5) is therefore invisible to an agent choosing hive density.

**Fix.** Publish the persisted quality/pollination factor and a labelled
opportunity in `engine/observe.ts#v6ObservationViews`/`buildObservation`, and
add an oilseed-specific bulletin line in
`tools/registry/observability.ts#getCropGuide` naming `manage_bees`/pollination
contracts as the enabling action.

**Positive regression.** At flowering, an observation on a sunflower field
reports pollination coverage and an opportunity naming the hive action; a
hive-less control shows the unmet opportunity.

**Negative regression.** A non-pollination-dependent crop does not emit the
opportunity; read tools stay read-only and reject oversized pages safely.

---

## SF-08 — Medium: no shared Sclerotinia pathogen between sunflower and dry bean

**Evidence class:** source-verified.

**Reality.** `engine/crop-quality.ts:567-589` `rotationPathogenPressure` counts
only records of the same `cropId`; there is no cross-host pathogen table or
any `sclerotinia` symbol in `src/`. The two-year interval for sunflower
(`:530`) is enforced, but a preceding `dry_bean` does not penalize the next
sunflower (or vice versa), despite the persona's defining shared-pathogen
trait.

**Fix.** Add an explicit host-group map (e.g. `SCLEROTINIA_HOSTS =
new Set(['sunflower','dry_bean'])`) in `engine/crop-quality.ts` and include
recent host-group records in `rotationPathogenPressure`/`diseaseIntervalInoculum`,
with the pressure consumed at `:359` in `refinedRotationQualityFactor`.

**Positive regression.** Sunflower after dry_bean shows positive pathogen
pressure and lower lot value than sunflower after a non-host crop; the
two-year interval remains satisfied for same-crop rotation.

**Negative regression.** Non-host rotations keep identical pressure/value; a
field with no history is unchanged.

---

## SF-09 — Medium: `fs25_boosted` catalog flag has no engine consumer

**Evidence class:** source-verified.

**Reality.** `catalog/data/crops/sunflower.json:71` sets
`pollination_effect:'fs25_boosted'` and `catalog/loader.ts:423-426` checks only
that the flag and `pollination_dependent` agree. The actual boost comes from a
parallel hardcoded table `engine/bees.ts:457-473` `CROP_POLLINATION`
(sunflower `[0.5, 0.7]`). Changing the catalog flag would not change behavior.
The flag is discoverable only through catalog data, not through any tool.

**Fix.** Derive required hives/sensitivity from the crop definition (or add a
validated cross-reference test between `CROP_POLLINATION` and the catalog row)
so `fs25_boosted` has a single source of truth, and surface it in
`get_crop_guide` (SF-07).

**Positive regression.** A catalogue-driven sensitivity change for sunflower
moves realized yield at flowering/harvest without editing `bees.ts`.

**Negative regression.** A crop with `pollination_effect:null` keeps factor 1
and is bit-identical.

---

## SF-10 — Medium: prevented-planting claim unavailable to sunflower despite day-165 deadline

**Evidence class:** source-verified.

**Reality.** `engine/timing-curves.ts:727` publishes sunflower final planting
day 165 and `:782/795` void coverage after it, but
`tools/registry/insurance.ts:285-288` rejects any crop absent from
`RMA_CROP_PROFILES` (corn/soybean only, `calibrated-finance.ts:135-159`) with
`UNSUPPORTED_CROP` before calculating `rmaPreventedPlantingFactor`
(`insurance.ts:333`). A sunflower acreage report cannot produce an indemnity.

**Fix.** Add a provisional sunflower RMA profile (prevented-planting factor,
finalPlantingDay 165) to `calibrated-finance.ts#RMA_CROP_PROFILES`, or route
`claim_prevented_planting` through the generic
`engine/insurance-engine.ts#preventedPlantingCents` with a state-derived factor
for non-RMA crops.

**Positive regression.** A filed sunflower acreage report plus a qualifying
event settles an indemnity through the Night `other_income` posting, bounded by
policy limits.

**Negative regression.** Missing acreage report or unlinked event rejects with
`ACREAGE_REPORT_MISSING`/`UNLINKED_EVENT` without cash movement.

---

## SF-11 — Medium: no sunflower variety in `VARIETIES`

**Evidence class:** source-verified.

**Reality.** `engine/varieties.ts:29-96` `VARIETIES` contains corn/soybean/
winter-wheat rows only; `varietiesForCrop('sunflower')` (`:100-102`) returns
`[]`. `crop-completion.ts:259-297` `resolveVarietyTraits` therefore yields
`undefined` for any sunflower `varietyId`, so maturity/cold/drought/disease
tradeoffs cannot be chosen for this crop even though `seed-sunflower` exists as
a product.

**Fix.** Add one or two provisional oilseed variety rows (RM/GDD/cold/drought/
disease/cost/yield) in `engine/varieties.ts#VARIETIES`, with provenance entries.

**Positive regression.** Selecting a short-RM sunflower variety changes
cold-risk/maturity discount and realized yield against a long-RM control.

**Negative regression.** A crop with no registered varieties stays neutral and
does not throw.

---

## SF-12 — Low: per-lb price fed to a per-bushel combine-dockage formula

**Evidence class:** source-verified.

**Reality.** `crop-completion.ts:995-998` calls
`harvest.ts#combineLossFromSettings(effectData, crop.base_price.amount_cents)`
with 25¢/lb for sunflower; `harvest.ts:189-239` interprets that parameter as
`priceCentsPerBu` and derives `dockageCentsPerBu`. Basis mismatch (small
magnitude because cracked share is low).

**Fix.** Pass a bushel-equivalent price derived from the oilseed test weight
(25¢/lb × 28–32 lb/bu) in `crop-completion.ts`, or rename/overload the
parameter to `priceCentsPerUnit` and document the unit basis at `harvest.ts:191`.

**Positive regression.** A cracked-grain sunflower lot's dockage scales with
the bushel-equivalent price and matches the value implied by the catalog basis.

**Negative regression.** Corn/soybean calls keep identical dockage.

---

## SF-13 — Low: co-op contract channel excludes sunflower

**Evidence class:** source-verified.

**Reality.** `catalog/data/markets/markets.json:32-41` `coop_contract.crop_ids`
lists corn, soybean, winter_wheat, sugar_beet only; sunflower appears in
spot_elevator, direct_local, direct_csa and food_hub (`:15,46,60,88`). The
prompt's "co-op contract" outlet is unavailable for this crop.

**Fix.** Add `sunflower` to `coop_contract.crop_ids` in the catalog (with a
provisional provenance note) and regenerate catalog hashes via the sanctioned
script.

**Positive regression.** A sunflower lot is accepted by the co-op channel and
settles with its published premium/terms.

**Negative regression.** Crops not enumerated keep their existing channel set;
catalog cross-reference validation still passes.

---

## SF-14 — Low: stone bruise dockage and lodging loss have no sunflower production caller

**Evidence class:** source-verified.

**Reality.** `engine/soil-grading.ts:173-176` `STONE_SENSITIVE_CROPS` = {potato,
sugar_beet}, so `crop-completion.ts:915-919` sets `stoneDockage = 0` for
sunflower; `timing-curves.ts:514` `lodgingLossFactor` is called only from
`validity/metamorphic.ts:120`, not from settlement. Rock-ingestion downtime
still applies (`crop-completion.ts:1003-1010`).

**Fix.** Add `sunflower` to `STONE_SENSITIVE_CROPS` (oilseed seed-bed stones
bruise/dock) and call `lodgingLossFactor` from the harvest factor chain in
`crop-completion.ts:838-872` using persisted stand lodging state.

**Positive regression.** A stony/lodged sunflower field realizes lower yield or
grade than a clean/standing control at the same seed and weather.

**Negative regression.** Fields with stone load 0 and no lodging are
unchanged; other crops' dockage is unchanged.
