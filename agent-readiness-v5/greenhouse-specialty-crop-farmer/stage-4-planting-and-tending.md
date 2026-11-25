# Stage 4 — Planting and tending

## Intent and design references

`prompts/07-greenhouse-specialty-crop-farmer.md` §3.4 requires `plant_field`, sticky-card scouting, beneficial releases, pest pressure and label/REI gates. Design references are `lat.md/crops#Crop development`, `lat.md/crops#Greenhouse climate and IPM`, `lat.md/precision-agronomy#Pest pressure`, `lat.md/compliance-trade#Application label checks`, and `lat.md/weather#Field weather`.

## Public route, prerequisites and capacity

- `plant_field` is registered in `src/farmbench/tools/registry/field-work.ts:87-115`; `spray_field` at `:117-135`; `harvest_field` at `:371-382`.
- Standard planting requires the full field, positive seed units, a serviceable machine/operator or a queued order, and passes through frost/trafficability/rotation/label checks (`src/farmbench/tools/registry-work-order-planting.ts:187-879`).
- Spray booking requires product inventory, rate, label checks and a qualified operator at activation (`src/farmbench/tools/registry-work-orders.ts:1033-1168`; `src/farmbench/tools/registry-work-order-activation.ts:193-265`).
- REI blocks activation of any affected field order unless a supervisor override is recorded (`registry-work-order-activation.ts:373-521`).
- Scheduler resources derive from real crew and serviceable fleet (`src/farmbench/engine/scheduler/capacity.ts:79-109`).

These routes are exposed and generally functional. The protected-specific information/treatment seams are not.

## Sticky-card scouting

`scoutGreenhouse` charges 1,000 cents, enforces a three-day cooldown and returns a noisy count (`src/farmbench/engine/greenhouse-climate.ts:201-243`). The count is:

`floor(uniform × 40 × (0.5 + clamp(degreeHours / 600, 0, 1)))`

**Broken — source-verified.**

1. **It does not feed the spray decision.** `sprayThresholdBlock` reads only `field.scoutingHistory` (`src/farmbench/tools/registry/field-work-resistance.ts:89-125`). `scoutGreenhouse` writes only `greenhouseClimate.stickyCount` and scout date; it creates no scouting-history treatment record.
2. **Settlement and scouting disagree.** `scout_field` calls `fieldPestQuality` with beneficial suppression but omits `greenhouseDiseaseFactor` (`src/farmbench/tools/registry/field-work.ts:443-460`), while agronomy settlement includes that factor (`src/farmbench/engine/agronomy.ts:889-920`).
3. **The pressure proxy is recoverable.** `manage_greenhouse status` publishes exact `degreeHours` (`greenhouse.ts:131`) and the count formula uses `degreeHours / 600`. The noisy count plus exact degree-hours reveals the hidden pressure proxy, contrary to the “no hidden pressure” intent.
4. **No action threshold or alert uses sticky count.** `greenhouseAlerts` checks only humidity and overdue scouting (`greenhouse-climate.ts:262-300`).

## Beneficial releases

`manage_greenhouse beneficials` calls the paid, capped `releaseBeneficials` path and then increments `climate.beneficialReleases` (`greenhouse.ts:92-114`; `src/farmbench/engine/beneficials.ts:69-128`). This is a real cash/state mutation.

**Broken — source-verified.**

1. **Unknown IDs silently become lady beetles.** The handler defaults any missing/invalid `beneficialId` to `lady_beetle` (`greenhouse.ts:94-98`) instead of returning `UNKNOWN_PRODUCT`/`VALIDATION_ERROR`.
2. **Production suppression is crop-blind.** `fieldPestSuppression` takes the minimum suppression across every pest ID in every beneficial profile (`src/farmbench/engine/agronomy.ts:298-311`) and agronomy applies that one factor to the crop's aggregate pest quality (`agronomy.ts:913`). A soybean-aphid predator can therefore reduce potato pest pressure even when that pest is irrelevant.
3. **Climate biofactor is generic.** `greenhouseDiseaseFactor` reduces its disease multiplier for any beneficial count (`greenhouse-climate.ts:109-120`), and agronomy divides the entire pest-quality channel by it (`agronomy.ts:915-920`). The named field release and the anonymous climate counter are parallel, overlapping mechanics.

The prior G10 helper-level fix is real: `beneficialSuppression(field, clock, pestId)` targets named pests (`beneficials.ts:158-185`), and `scout_field` uses the crop profile. The production settlement caller does not.

## Protected frost and weather behavior

- Nightly frost kill uses `frostBufferC(field)` (`agronomy.ts:1051-1058`).
- Planting uses the protected-adjusted forecast (`src/farmbench/tools/registry-work-order-planting.ts:785-825`).
- Harvest still calls `frostHarvestGate` without `protectedBufferC` (`src/farmbench/tools/registry-work-order-harvest.ts:212-253`), although the helper accepts it (`src/farmbench/engine/weather.ts:1082-1100`). Protected harvest can still return `FROST_RISK` using open-field cold.
- Greenhouse heat/vent temperatures do not alter crop GDD or heat/frost stress; those use outside field weather (`agronomy.ts:814-874`, `:1190-1210`).

## Observations and invariants

Humidity/scout alerts reach `buildObservation`, and `get_field_status` exposes REI, infection pressure, frost damage and disease telemetry. However, `get_field_status` does not expose the greenhouse climate seam or sticky-count treatment advice. `assertGreenhouseState` validates basic climate bounds only (`src/farmbench/engine/state/invariants-extra.ts:848-874`).

## 365-day feasibility

A crop can be planted and tended through ordinary field tools, but the persona's under-cover IPM loop is advisory: sticky cards do not unlock or block sprays, and beneficial effects are broader than their target profiles. Combined with Stage 3 scale limits and Stage 5 harvest/postharvest defects, the full protected tending path cannot be considered reliable for a 365-day strategy.

## Exact fixes

- **V5-G11:** import `frostBufferC` in `registry-work-order-harvest.ts` and pass `protectedBufferC` into `frostHarvestGate`; use the same adjusted forecast for warnings and quality risk.
- **V5-G12:** have `scoutGreenhouse` append a bounded greenhouse scouting record with coarse pressure/treatment advice, connect it to `sprayThresholdBlock`, add high-count beneficial alerts, include greenhouse disease in `scout_field`, and stop publishing exact degree-hours.
- **V5-G13:** reject unknown beneficial IDs; aggregate only crop-relevant pest profiles/channels; separate anonymous climate-disease mitigation from named field releases.
- **V5-G05/G18:** route protected temperature and season-extension effects into actual crop development and work windows.

## Stage verdict

**Partially functional.** Ordinary planting, spray and REI machinery works, and paid beneficial releases mutate state. Protected scouting is not decision-grade, beneficial settlement is crop-blind, temperature control is not agronomic, and harvest frost remains open-field.
