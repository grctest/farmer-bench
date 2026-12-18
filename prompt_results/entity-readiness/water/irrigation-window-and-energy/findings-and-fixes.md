# Findings and fixes — irrigation window, stage weights and energy

Re-derived from current source. Evidence class for every finding: **source-verified**. Runtime was
**not re-probed** (no authorized dispatcher probe); source arithmetic and call graph only.
Persona declared: seed `1`, default ruleset, `standard` opening, 365-day horizon.

Severity key: Critical = core-loop blocker / state corruption / harness crash / money mint;
High = advertised capability dead, materially misleading, economically exploitable, major compliance gap;
Medium = partial mechanic, hidden state, material agent friction; Low = localized schema/document/helper drift.

## Open findings

### IEW-01 — Medium [source-verified] — catalog drought cut is not carried to the held right's allocation or to every field advisory

**Where (exact symbols).**
- `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability` (well `1−0.25·severity`, reclaimed `1−0.1·severity`, surface cutoff `0.35+(1−reliability)·0.5`) and `#selectWaterSource` (filters `annual_limit_ml × availability ≥ requiredMl`).
- `src/farmbench/tools/registry/water.ts#waterToolEntries` / `buy_water_right`: `deliverableCapacityLpm = waterSourceDailyCapacityLpm(source, severity)` gates the purchase (line 406–424), but the persisted `capacityLpm = Math.round(reliableFlowLpm)` is the *undroughted* reliable flow (line 425), and `availabilityFactor` is reported in `data` only — it is never written to `right.curtailmentPct` (line 443–461).
- `src/farmbench/engine/water-rights.ts#remainingMlForRight` uses only `allocatedMlForRight × (1 − curtailmentShareForRight(right)) − usedMl`; the catalog availability never reduces the annual volume. `#wellCapacityMm` does thread `right.sourceType` at feasibility (`water-rights.ts:825`) and settlement (`water-rights.ts:1801–1806`), so the surface/reclaimed *flow* cut does reach those two gates.
- `src/farmbench/tools/registry/water.ts:238` (`get_water_status` field row `wellCapacityMmAtAcres`) and `src/farmbench/engine/observe-alerts.ts:3812` (`fieldDecisionProjection.flowPerHour`) call `wellCapacityMm(well, field.acres, severity)` **without** `sourceType`, so both fall back to the `'well'` 25% cut even for a `sourceType: 'surface'` right. `get_water_status` also reports `rights[].remainingLitres = (annualLimitMl − usedMl) × LITRES_PER_ML` (line 226–231), ignoring curtailment, while `fieldWaterBudgetView.remainingMl` uses the curtailment-aware helper.

**Why it matters.** An agent choosing a source under drought sees a per-field capacity/flow computed with the well curve (overstated for a surface right) and a full annual allocation, while the order gate and settlement clamp using the source-specific curve. The source-choice decision is therefore made against the wrong daily capacity; the clamp is disclosed after the fact by `IRRIGATION_CAPACITY_CLAMPED` (`water-rights.ts:1820–1841`), but the misleading advisory precedes it.

**Refutation of the historical caveat wording.** The prompt's post-remediation note says "only the 25% well cut reaches feasibility and settlement." Current source does **not** support that: `checkIrrigationFeasibility` (via `field-work-irrigation-gates.ts:73`) and `applyIrrigateCompletion` (line 1804) both pass `right.sourceType`, so `droughtAvailabilityForSource` (line 150–159) applies the surface cutoff to the capacity at those gates. The real open gap is (a) the annual allocation is never curtailed and (b) the two field-level advisory readers omit `sourceType`.

**Exact fix.** In `get_water_status` (`tools/registry/water.ts:236–240`) and `fieldDecisionProjection` (`observe-alerts.ts:3810–3818`), pass the held right's source type to `wellCapacityMm`: `wellCapacityMm(well, field.acres, severity, fieldRight?.sourceType ?? 'well')` (resolve `fieldRight` before the reduce in both readers). Compute `rights[].remainingLitres` in `get_water_status` from `remainingMlForRight`/`fieldWaterBudgetView` rather than raw `annualLimitMl − usedMl`, so any persisted curtailment is shown. If the design intent is to curtail the *seasonal volume* as well as the daily flow, do it in one place only: persist `curtailmentPct = round((1 − availabilityFactor) × 100)` on the right and stop applying `waterSourceDroughtAvailability` a second time in `wellCapacityMm` for that right; otherwise the cut is double-applied. The minimal, non-double-counting fix is the advisory alignment plus disclosure.

**Positive regression.** Under a severe drought (`droughtSeverityForState` ≥ surface cutoff 0.475) with a held `river_surface_right`, `get_water_status` field row capacity and `waterService.flowPerHour` must equal the surface-cut capacity (≈0 at severity 1) and must match the value the order gate uses; `remainingLitres` must equal `remainingMlForRight × LITRES_PER_ML` for the right.

**Negative regression.** With `droughtSeverity = 0` or a `well` right, both readers must remain byte-identical to today's 25%-curve output; a surface right outside drought must show full capacity.

### WATER-A — Medium [source-verified] — provisional default right/well still bypasses catalog source selection

**Where (exact symbols).** `src/farmbench/engine/water-rights.ts#ensureFieldWater` (line 257–293) lazily creates `#defaultRight` (id `WR-<fieldId>`, `sourceType: 'well'`, 25 ML, no `expiresYearIndex`) and `#defaultWell` for any parcel where `#parcelSupportsIrrigation` finds `irrigation_pivot` or `home_yard` (line 185–193, 216–243). `#defaultWellCapacityLpm` (line 165–172) right-derives and caps flow at `DEFAULT_WELL_FLOW_LPM = 3,000`, so the bypass is bounded (~47 LPM continuous for 25 ML) rather than an unlimited mint.

**Why it matters.** A pivot/home-yard field can irrigate for the whole 365-day horizon without ever calling `buy_water_right`, without a catalog tariff (`energyCostCentsPerKwh` absent → `DEFAULT_ELECTRICITY_CENTS_PER_KWH` fallback at settlement, `water-rights.ts:1920–1926`), and without expiry/renewal. That weakens the advertised priced source-selection loop for the most common irrigated parcel type. This is a residual of the prior report's WATER-A; the prompt's post-remediation notes do not list it as resolved, and the source confirms it is still live. It is ranked Medium (not High) because flow is bounded and the docs frame it as a provisional starting asset.

**Exact fix.** In `#defaultRight`, set `expiresYearIndex: yearIndex + 1` and `curtailmentPct`/`provisionalDefault: true`; in `fieldWaterBudgetView` and `get_water_status`, publish `provisionalDefault: true` and the expiry so the agent sees it is not a purchased catalog right. If the benchmark intends purchase to be mandatory, make `ensureFieldWater` return `undefined` for un-purchased `irrigation_pivot` parcels while keeping `home_yard` as the legacy well.

**Positive regression.** A pivot field with no purchase: `get_water_status` marks the right provisional with a day-365 expiry; after the year boundary `#ensureFieldWater` returns `undefined` and the order gate returns `NO_WATER_RIGHT` until `buy_water_right`.

**Negative regression.** A field with a purchased `river_surface_right` keeps its catalog limit, tariff, expiry and reliability; the provisional default is never substituted.

### IEW-02 — Low [source-verified] — energy is economically negligible (caveat, no code fix required)

**Where.** `water-rights.ts#irrigationEnergyKwh` (1.8 kWh/ML default; well 1.8, surface 0.9), `#irrigationEnergyCostCents` (12 ¢/kWh default; surface 11, reclaimed 10), `catalog/water.ts#waterSourceCostCents`, `tools/registry/water.ts#waterToolEntries` `settledCostCentsPerMl`.

**Arithmetic (source-derived).** Surface: `0.9/0.65 × 11 ≈ 15.2 ¢/ML` × 80 ML ≈ 1,219 ¢ (≈$12.19) for a whole season. Well: `1.8/0.65 × 12 ≈ 33.2 ¢/ML` × 25 ML ≈ 831 ¢ (≈$8.31). A right purchase alone costs `80×2,500 + 420×100 + acres×1,000 ≥ 282,000 ¢` (≈$2,820). The electricity bill is ~0.3–0.4% of the right price and is dwarfed by crop revenue; it cannot decide a scheduling pass.

**Fix.** None in code. Keep the `settledCostCentsPerMl`/`projectedEnergyCostCents` disclosures; do not claim the bill is a decision lever. Economic viability stays **Not verifiable** without an authorized seeded run.

**Positive regression.** A seeded season shows `sum(irrigationEvents[].costCents)` an order of magnitude below right-purchase and crop-revenue lines.

**Negative regression.** A forged `electricityCentsPerKwh` in `irrigate_field` is echoed in `ignoredArgs` and settlement still uses `right.energyCostCentsPerKwh` (already covered by RESOLVED-6).

### WF-01 — Low [source-verified] — `buy_water_right` `acres` argument is read but has no effect

**Where.** `src/farmbench/tools/registry/water.ts#waterToolEntries` / `buy_water_right` line 339–346 reads `acres = numberArg(input, 'acres', field.acres)` and validates it, but price (line 368–372) and `acquireWaterRight` (line 443–451) always use `field.acres`; the key is echoed in `ignoredArgs` (line 361–362).

**Why it matters.** Localized schema drift only — no money mint, no gate bypass; the caller is told the value was ignored.

**Exact fix.** Either drop `acres` from the provider-facing schema for `buy_water_right` (keep it only in the ignored-arg contract) or rename the validated value to `requestedAcres` in `data` so it is not presented as priced.

**Positive regression.** `buy_water_right` with `acres` equal to `field.acres` behaves exactly as today.

**Negative regression.** `buy_water_right` with a smaller `acres` still returns the full `field.acres` price and lists `acres` in `ignoredArgs`.

## Resolved since prior audit (do not re-report as open)

All below are **source-verified** in the current tree and were checked, not assumed:

- **Prior WATER-B (re-purchase reset usage) — resolved.** `water-rights.ts#acquireWaterRight:330` sets `usedMl: Math.min(priorRight?.usedMl ?? 0, source.annualLimitMl)`; a re-buy cannot reset the annual cap.
- **Prior WATER-D (expiry not observable) — resolved.** `observe-alerts.ts#fieldDecisionProjection` publishes `expiresYearIndex` (line 3878) and refines a `NO_WATER_RIGHT` probe to `WATER_RIGHT_EXPIRED` (line 3833–3840); `WATER_REJECTION_SENTENCES`/`waterRejectionEnablingTool` (line 3313–3345) map every code to a sentence and enabling tool; `get_winterisation_status` publishes the day-280 deadline and repair cost.
- **Prior WATER-C — reframed as IEW-01** (the surface *flow* cut does reach feasibility/settlement; the remaining gap is the annual allocation and the two advisory readers).
- **Prior WATER-E — reframed as IEW-02.**
- **Prior WATER-F/G / IEW-03 doc drift — resolved.** Only `yield.ts#waterStressFactor` is advisory (`agronomy.ts#etWaterQualityCounterfactual` / `#etWaterQualityFactor` and `soil.ts#waterStress` are the live path, `agronomy.ts:130,1949`); `fieldWaterBudgetView` is a live read on `get_field_status` (`tools/registry/observability.ts:635`); `frostGuardActiveOn` is the canonical guard predicate (`water-operations.ts:485`, `water-rights.ts#frostGuardActiveOn`).
- **WF-02 — resolved.** `water-rights.ts#fieldSetbackDistancesFromFeatures` (line 1503) feeds `community.ts#waterSetbackGate` (line 916), called by `tools/registry/community.ts:1961`.
- **`cropCoefficient`/`CROP_COEFFICIENT_STAGE_BANDS`** (`weather.ts:1728–1743`) are the stage-banded ET authority used at `agronomy.ts:1937`; `agronomy.ts#etWaterQualityCounterfactual` (line 218) is the named settlement diagnostic.
- **RESOLVED-5/6 — resolved.** Capacity clamp is disclosed as `IRRIGATION_CAPACITY_CLAMPED` (`water-rights.ts:1820–1841`); caller tariff overrides are echoed in `buy_water_right.ignoredArgs` and settlement reads `right.energyCostCentsPerKwh` (`water-rights.ts:1920–1932`).
- **`applyWinteriseCompletion` doc drift — resolved.** Live caller at `crop-completion.ts:1773`.
- **Live tool-name notes honoured.** `sensorIrrigationAdvice` → `schedule_irrigation` (`crop-animal-expansion.ts:294`), `walkPivotInspection` → `inspect_pivot` (`field-work.ts:505`), `setOutletBlocked` → `manage_water_ops` block/unblock (`water-operations.ts:325`), tile repair → `repair_tile` (not `repair_tile_blowout`).

## Verification status

No `bun test`, check chain, live model provider or dispatcher probe. Runtime behavior **not re-probed**; no committed artifact used as proof of current behavior. See [verification.md](verification.md).
