# Findings and fixes

Source-only audit of the `river_surface_right` water source, re-derived **2026-12-29** from the
current `src/` tree. Evidence class **source-verified** for every finding; **no fixed-seed dispatcher
probe** was run. Fixed run context: seed `river-surface-audit-01`, ruleset `standard`, canonical
opening plus the `irrigated_120` pivot parcel, 365-day horizon (second season for repeatability).

Severity legend: **Critical** (core-loop blocker, state corruption, harness crash, money mint) ·
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) ·
**Low** (localized schema/document/helper drift).

## Summary

| ID | Severity | Title | Status |
|---|---|---|---|
| RS-01 | — | Surface drought cutoff on an already-held right | **resolved** (re-verified) |
| RS-02 | High | Free implicit `well` right on every pivot/home parcel bypasses the surface right | implemented (implicit flag, no NAV, capped capacity) |
| RS-03 | High | Observation `waterService.flowPerHour` applies the well drought curve to a surface right | implemented and verified |
| RS-04 | High | A one-year purchase stays usable for two crop years | implemented and verified |
| RS-05 | Medium | `buy_water_right` never checks `parcelSupportsIrrigation` | implemented and verified |
| RS-06 | Medium | Observation `remainingMl` ignores drought cut and `curtailmentPct`; `status: 'curtailed'` is unreachable | implemented and verified |
| RS-07 | Low | `get_water_status` reads `plannedMm`/`plannedAcres` that its closed read schema drops | implemented and verified |
| RS-08 | Low | Observation tariff quotes the ideal-energy tariff (10 ¢/ML), not the settled 15.23 ¢/ML | implemented and verified |
| RS-09 | Low | Engine drought curve resolves by `source_type`, not the purchased source id | implemented and verified |
| RS-10 | Low | Sanctioned setback distances can never breach on the irrigable parcels | implemented and verified |
| RS-11 | Low | `selectWaterSource` filters on drought-adjusted limit, docs say raw limit | implemented and verified |
| RS-12 | Low | `usedMl`/`volumeMl` are floats, not integer litres | implemented and verified |

---

## RS-01 (resolved) — Surface drought cutoff is applied to a held right

Re-verified: `engine/water-rights.ts#checkIrrigationFeasibility` and `#applyIrrigateCompletion` pass
`right.sourceType` into `#wellCapacityMm`, which delegates to `catalog/water.ts#waterSourceDroughtAvailability`.
A held `surface` right therefore drops to zero capacity at severity ≥ 0.475. **Do not re-report.**

---

## RS-02 (High) — Free implicit well bypasses `river_surface_right`

**Where:** `engine/water-rights.ts#ensureFieldWater` → `#parcelSupportsIrrigation` (`irrigation_pivot`
or `home_yard`) → `#defaultRight` (25 ML, source type `well`, no `expiresYearIndex`, no cost) +
`#defaultWell` (`#defaultWellCapacityLpm` ≈ 47.57 LPM).

**Trace:** `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` passes the
catalog parcel features into `checkIrrigationFeasibility`; on `irrigated_120` (`irrigation_pivot`)
`ensureFieldWater` lazily creates `WR-<fieldId>` + `WELL-<fieldId>` and the successful order
persists them (`state: { ...escalatedState, water: feasibility.water }`). The agent can then irrigate
25 ML/yr at no capital cost. `scoring.ts#waterRightCapitalCents` counts `acres × 1,000 ¢` of NAV for
a right that was never purchased. The catalog `river_surface_right` (80 ML, 315 LPM, 282,000 ¢) is
therefore strictly dominated for any drought-free season.

**Fix:** require an explicit purchase or an explicit opening seed. Remove the lazy grant from
`ensureFieldWater` (or mark the implicit right `implicit: true` on `WaterAllocationState`, exclude it
from `waterRightCapitalCents`, and cap its capacity at the settled catalog row). Preferred: no
lazy grant; `irrigate_field` on a right-less field returns `NO_WATER_RIGHT` with
`enablingTool: buy_water_right`.

**Regression — positive:** `irrigated_120` field with no purchased right, `irrigate_field mm=20` →
`NO_WATER_RIGHT` with `enablingTool: buy_water_right`; `waterRights` NAV is 0.
**Regression — negative:** after `buy_water_right sourceId=river_surface_right`, the same call
succeeds, `WR-<id>` has `sourceType: 'surface'`, `annualLimitMl: 80`, `expiresYearIndex: year+1`, and
`waterRights` NAV is `acres × 1,000`.

---

## RS-03 (High) — Observation reports the well curve for a surface right

**Where:** `engine/observe-alerts.ts#fieldDecisionProjection` (`waterService.flowPerHour`/`dailyCapacityMm`).

**Trace:** `wellCapacityMm(serviceWell, field.acres, droughtSeverity)` omits the fourth argument, so
it defaults to `sourceType = 'well'` and applies `1 − 0.25·severity`. With a held surface right and
`droughtSeverity = 1`, the real gate capacity is 0 but the observation reports
`flowPerHour ≈ 14,175 L/h` and `dailyCapacityMm ≈ 2.9 mm/day`. The agent is told the river is
flowing while the order gate will refuse every pass.

**Fix:** pass `serviceRight?.sourceType` as the fourth argument (defaulting to `'well'` only when no
right exists), and derive `flowLpm` from the same `droughtAvailabilityForSource` the gate uses.

**Regression — positive:** a held `surface` right at `droughtSeverity = 1` yields
`waterService.flowPerHour === 0` and `dailyCapacityMm === 0`.
**Regression — negative:** the same right at `droughtSeverity = 0` yields `flowPerHour === 18,900`
(315 LPM × 60), equal to the gate's deliverable flow.

---

## RS-04 (High) — One-year purchase is usable for two crop years

**Where:** `engine/water-rights.ts#acquireWaterRight` (`expiresYearIndex = yearIndex + max(1, years)`)
combined with `engine/water-rights.ts#ensureFieldWater` (`right.expiresYearIndex < yearIndex`).

**Trace:** buy at `yearIndex = 0` with `years = 1` → `expiresYearIndex = 1`. `ensureFieldWater` only
rejects when `expiresYearIndex < yearIndex`, so the right stays live in year 0 **and** year 1 and
`normalizeWater` resets `usedMl` at the year boundary. An 80 ML right bought for one year therefore
delivers up to 160 ML over two seasons, halving the effective per-ML price. `scoring.ts#
waterRightCapitalCents` also carries the 40,000 ¢ residual for the second year.

**Fix:** make the expiry check exclusive: `right.expiresYearIndex <= yearIndex` (or write
`expiresYearIndex = yearIndex + Math.max(1, years) - 1` at acquisition). Pick one authority — the
gate and `waterRightCapitalCents` must use the same predicate.

**Regression — positive:** buy with `years: 1` in year 0 → at `yearIndex = 1`, `ensureFieldWater`
returns `undefined` and `irrigate_field` reports `WATER_RIGHT_EXPIRED`.
**Regression — negative:** within year 0 the same right accepts irrigation up to 80 ML, then
refuses `WATER_RIGHT_EXCEEDED`.

---

## RS-05 (Medium) — `buy_water_right` does not check parcel irrigation support

**Where:** `tools/registry/water.ts#waterToolEntries` (`buy_water_right`).

**Trace:** the handler validates the field, source, `acres`, `years` and cash but never calls
`parcelSupportsIrrigation(features)`. A parcel with no `irrigation_pivot`/`home_yard`
(`hill_quarter_160`, `dads_place_240`) can buy `river_surface_right` and irrigate at uniformity 100 %
(no pivot is required by `applyIrrigateCompletion`), bypassing the physical gate the helper exists
to express.

**Fix:** in `buy_water_right`, resolve the parcel features (as `parityWellCapacityLpm` already does)
and refuse with `VALIDATION_ERROR` / `rejectionCode: PARCEL_NOT_IRRIGABLE` plus
`enablingTool: install_tile`-style guidance (or point the agent at `build_structure`/pivot install)
when `parcelSupportsIrrigation(features) === false`.

**Regression — positive:** `buy_water_right` on `hill_quarter_160` → `VALIDATION_ERROR` naming the
missing `irrigation_pivot` feature; state unchanged.
**Regression — negative:** `buy_water_right` on `irrigated_120` succeeds with `rightId: WR-...`.

---

## RS-06 (Medium) — Observation remaining volume ignores curtailment and the drought cut

**Where:** `engine/observe-alerts.ts#fieldDecisionProjection` (`waterService.remainingMl`,
`waterService.status`).

**Trace:** `remainingMl` is `annualLimitMl − usedMl`, ignoring `remainingMlForRight` (which applies
`allocationMl × (1 − curtailmentPct) − usedMl`). `status` only becomes `'curtailed'` when persisted
`curtailmentPct > 0`, which no engine writer sets, so a drought-cut surface right reports `remainingMl`
of up to 80 ML and `status: 'ok'` unless the 1 mm probe also fails through another code.

**Fix:** use `remainingMlForRight(serviceRight)` for `remainingMl`, and set `status: 'curtailed'`
when `droughtAvailabilityForSource(serviceRight.sourceType, droughtSeverity) < 1` (or when
`curtailmentPct > 0`).

**Regression — positive:** a surface right in an active drought reports `status: 'curtailed'` and
`remainingMl` scaled by the availability factor.
**Regression — negative:** no drought, no curtailment → `status: 'ok'` and `remainingMl = 80`.

---

## RS-07 (Low) — `get_water_status` schema drops `plannedMm`/`plannedAcres`

**Where:** `tools/registry/water.ts#waterToolEntries` (`get_water_status`) vs
`tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (read-only narrowing).

**Trace:** the handler reads `plannedMm` and `plannedAcres` to compute
`projectedEnergyCostCents`, but the exported provider schema for `get_water_status` is a closed
read schema whose property list excludes both keys, so a schema-driven provider that passes them
gets a `VALIDATION_ERROR`. The projection branch is dead for providers.

**Fix:** either add `plannedMm`/`plannedAcres` to the read-tool schema allow-list for
`get_water_status` (with numeric bounds), or remove the handler branch.

**Regression — positive:** `get_water_status(plannedMm=20, plannedAcres=40)` returns a
`projectedEnergyCostCents` and passes schema validation.
**Regression — negative:** an unknown key still fails closed with `VALIDATION_ERROR`.

---

## RS-08 (Low) — Observation tariff omits the pump-efficiency divisor

**Where:** `engine/observe-alerts.ts#fieldDecisionProjection` (`waterService.tariffCentsPerUnit`).

**Trace:** `tariffCentsPerUnit = waterSourceCostCents(servedSource, 1)` = `round(0.9 × 11)` = 10 ¢/ML.
Settlement charges `irrigationEnergyKwh` = `ML × 0.9 / 0.65` and costs `11 ¢/kWh` → **15.23 ¢/ML**.
`get_water_status` publishes both `costCentsPerMl` (9.9) and `settledCostCentsPerMl` (15.23); the
observation publishes only the former as `tariffCentsPerUnit`.

**Fix:** publish `settledCostCentsPerMl` (energy / `DEFAULT_PUMP_EFFICIENCY` × tariff) on the
observation as `tariffCentsPerUnit`, or keep both fields and rename the ideal one explicitly.

**Regression — positive:** observation `tariffCentsPerUnit` equals the rounded
`irrigationEnergyCostCents` per ML.
**Regression — negative:** `get_water_status.sources[].settledCostCentsPerMl` and the observation
tariff agree for both catalog sources.

---

## RS-09 (Low) — Drought curve resolved by source type, not source id

**Where:** `engine/water-rights.ts#droughtAvailabilityForSource` (uses
`catalogWaterSourceForType(sourceType)` from the bundled JSON, not `context.catalog`).

**Trace:** the engine picks the first bundled row whose `source_type` matches. Today the catalog
contains one surface row and one well row, so `river_surface_right` is correct; a second surface row
or a runtime-overridden catalog would silently reuse the first row's reliability cutoff.
`sourceToEngine` (`tools/registry/water.ts`) also drops `reliability_pct` when building
`WaterSourceLike`, so the engine has no per-right reliability.

**Fix:** persist the purchased `sourceId` (or the reliability/availability curve) on
`WaterAllocationState` at `acquireWaterRight`, and have `droughtAvailabilityForSource` resolve by
that id from the run's catalog.

**Regression — positive:** a surface right bought from a 60 % reliability row uses cutoff 0.55, not
the 75 % row's 0.475.
**Regression — negative:** `river_surface_right` keeps cutoff 0.475 (from `reliability_pct: 75`).

---

## RS-10 (Low) — Sanctioned setback distances cannot breach on the irrigable parcels

**Where:** `engine/water-rights.ts#fieldSetbackDistancesFromFeatures` vs `#fieldWaterSetbackCheck`.

**Trace:** `irrigation_pivot` → 60/60/60 m; `home_yard` → 60/45/25 m. The breach bands are well
< 30 m & > 15 mm, water < 10 m & > 20 mm, house < 15 m & > 25 mm. No sanctioned value is inside any
band, and `set_field_setbacks` echoes caller overrides. The 0.7 efficacy multiplier and the third
breach escalation never fire for `irrigated_120` or `home_place_40` (only `flood_risk` carries
water 8 m).

**Fix:** either make the feature-derived distance fall inside the band for a genuinely close
parcel (e.g. a `flood_risk` water boundary is already 8 m), or allow bounded caller distances
(`withFieldSetbacks` already clamps them) when the parcel carries a wellhead/stream feature, or
state explicitly in the readout that no setback applies.

**Regression — positive:** `river_bottom_80` (`flood_risk`) with `mm = 30` delivers
`30 × 0.7` soil water and emits `runoff_routing:irrigation_water_to_ditch`.
**Regression — negative:** the same parcel at `mm = 20` has `breach: false`, `efficacyFactor: 1`.

---

## RS-11 (Low) — `selectWaterSource` filter wording drift

**Where:** `catalog/water.ts#selectWaterSource` vs `lat.md/catalog-domains.md`.

**Trace:** the code filters `source.annual_limit_ml * availability >= requiredMl` (a stricter, more
correct test than the raw annual limit), while the prompt/docs phrase the gate as
`annual_limit_ml ≥ requiredMl`. No behavioural defect for `river_surface_right`; just doc drift.

**Fix:** update the prose to state the drought-adjusted limit is the filter, or split the filter into
`availability > 0 && annual_limit_ml >= requiredMl && annual_limit_ml * availability >= requiredMl`.

**Regression — positive:** with `droughtSeverity = 0.4` (availability 0.158 → 12.6 ML) and
`requiredMl = 20`, `river_surface_right` is not selected.
**Regression — negative:** with `droughtSeverity = 0` and `requiredMl = 80`, `river_surface_right`
is selected.

---

## RS-12 (Low) — Float litres in `usedMl`/`volumeMl`

**Where:** `engine/water-rights.ts#applyIrrigateCompletion` (`right.usedMl + volumeMl`,
`event.volumeMl`), `#irrigationVolumeLitres`.

**Trace:** the prompt asks for integer litres and cents. `costCents` is a safe integer and is
enforced by `assertWater`, but `volumeMl` and `usedMl` are floating-point. `assertWater` only
requires `nonNegativeFinite`, so a rounding boundary can leave `usedMl` a fraction above
`annualLimitMl` within the `1e-9` slack.

**Fix:** round litres at the event boundary (`Math.round(volumeMl * 1e6) / 1e6`) and assert
`usedMl <= annualLimitMl` exactly at that precision, or store integer litres.

**Regression — positive:** after a 20 mm pass over 40 ac, `event.volumeMl` is a value that satisfies
`Math.abs(volumeMl * 1e6 - Math.round(volumeMl * 1e6)) < 1e-9`.
**Regression — negative:** a pass that would exceed the cap is clamped to the remainder exactly.

---

## Confirmed resolved (do not re-report)

- **RS-01** — the surface drought cutoff is applied to a held right at order and settlement.
- **WF-02** — `fieldSetbackDistancesFromFeatures` / `withFieldSetbacks` and `waterSetbackGate`
  publish the binding neighbour/distance.
- **RESOLVED-1/2/4** — burst feasibility gate, live `frostGuardActiveOn`, and wired
  `applyWinteriseCompletion` all hold.
- `fieldWaterBudgetView` and `frostGuardActiveOn` have live callers; `yield.ts#waterStressFactor`
  and `timing-curves.ts#lodgingLossFactor` are advisory with no production settlement caller.

## Method

Every finding was derived by reading the current source and grepping callers. No runtime probe, no
`bun test`, no full check chain, no live provider. Committed artifacts were not used to establish
status.

## Implementation status (post-remediation, 2027-01-02)

All findings are implemented and verified by targeted tests in
`tests/unit/entity-readiness/water-river-surface-right.test.ts` (16 tests, all passing). The
implementation shares the water-rights seam with the concurrent domestic-well and
irrigation-window-and-energy remediations, so several fixes are exercised by both reports'
regression suites.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| RS-01 | — | Resolved (re-verified) | `engine/water-rights.ts#checkIrrigationFeasibility`, `#applyIrrigateCompletion` (source-graded availability) | `tests/unit/engine/water-rights.test.ts` surface-cut case; RS-03 tests |
| RS-02 | High | Implemented and verified (alternative fix) | `engine/water-rights.ts#defaultRight` (`implicit: true`), `engine/scoring.ts#waterRightCapitalCents` (excludes `implicit`), `engine/water-rights.ts#defaultWellCapacityLpm` (caps flow) | `water-river-surface-right.test.ts` RS-02: implicit pivot well → `waterRights` NAV 0 and capacity ≤ catalog reliable flow; purchased right → 40,000 ¢ NAV and flag cleared |
| RS-03 | High | Implemented and verified | `engine/observe-alerts.ts#fieldDecisionProjection` passes `serviceRight?.sourceType` + `serviceRight?.sourceId` to `wellCapacityMm` | RS-03: surface right at severity 1 → `flowPerHour === 0`, `dailyCapacityMm === 0`; no drought → `18,900` L/h |
| RS-04 | High | Implemented and verified | `engine/water-rights.ts#ensureFieldWater`, `#checkIrrigationFeasibility`, `#applyIrrigateCompletion` use `expiresYearIndex <= yearIndex`; `engine/scoring.ts#waterRightCapitalCents` and `engine/observe-alerts.ts#fieldDecisionProjection` match the same predicate | RS-04: `years: 1` bought in year 0 is `WATER_RIGHT_EXPIRED` at year 1, `ensureFieldWater` returns undefined, NAV 0 |
| RS-05 | Medium | Implemented and verified | `tools/registry/water.ts#waterToolEntries` (`buy_water_right`) calls `parcelSupportsIrrigation(features)` and refuses `NO_IRRIGATION_SYSTEM` | RS-05: `hill_quarter_160` refused with no cash/ledger change; `irrigated_120` succeeds |
| RS-06 | Medium | Implemented and verified | `engine/observe-alerts.ts#fieldDecisionProjection`: `remainingMl` and `waterBudget.remainingLitres` use `remainingMlForRight(right, droughtSeverity)`; `status: 'curtailed'` when persisted curtailment or drought availability < 1 | RS-06: drought-cut surface right → `status: 'curtailed'` and scaled `remainingMl`; no drought → `'ok'` and 80 ML |
| RS-07 | Low | Implemented and verified | `tools/registry/water.ts#waterToolEntries` (`get_water_status`) schema admits `plannedMm`/`plannedAcres` | RS-07 + IEW-04: schema validation passes, unknown key fails closed, projection returns a positive cost |
| RS-08 | Low | Implemented and verified | `engine/observe-alerts.ts#fieldDecisionProjection` `tariffCentsPerUnit` divides by `DEFAULT_PUMP_EFFICIENCY` and applies `droughtEnergyUpliftFactor` | RS-08 + IEW-05: observation tariff equals `get_water_status.sources[].settledCostCentsPerMl` |
| RS-09 | Low | Implemented and verified | `engine/water-rights.ts#acquireWaterRight` persists `sourceId`; `#droughtAvailabilityForSource` resolves by `sourceId` before source type; `wellCapacityMm`/`remainingMlForRight` pass it | RS-09: a surface-typed right with `sourceId: 'domestic_well'` resolves the well curve (`18.75` ML at severity 1); `river_surface_right` resolves 0 |
| RS-10 | Low | Implemented and verified | `tools/registry/water.ts#set_field_setbacks` accepts bounded caller distances (shared DW-04); `fieldSetbackDistancesFromFeatures` keeps the `flood_risk` 8 m water band | RS-10: `set_field_setbacks(distanceToWellM: 20)` on the home-yard parcel yields a 0.7 settlement depth; `flood_risk` 30 mm breach routes `runoff_routing:irrigation_water_to_ditch`, 20 mm does not |
| RS-11 | Low | Implemented and verified | `lat.md/catalog-domains.md` prose now states the drought-adjusted limit (`annual_limit_ml × availability`) is the filter | RS-11: `selectWaterSource` with severity 0.4 / 20 ML rejects the river; severity 0 / 80 ML selects it; `lat check` reports no new error for `catalog-domains.md` |
| RS-12 | Low | Implemented and verified | `engine/water-rights.ts#applyIrrigateCompletion` rounds `volumeMl` to whole litres (`Math.round(ml × 1e6) / 1e6`) and clamps `usedMl` at the annual limit | RS-12: 20 mm pass records integer-litre `volumeMl`; `usedMl <= annualLimitMl` |

### Intentional behaviour changes

- **Expiry boundary (RS-04):** a right is now expired when `expiresYearIndex <= yearIndex`. A
  purchase made with `years: 1` is usable only in the purchase crop year. `acquireWaterRight` still
  writes `expiresYearIndex = yearIndex + max(1, years)` (matching the prompt contract); only the
  validity comparison is exclusive, and it is now shared by the order gate, settlement, observation,
  and NAV.
- **Observation drought curtailment (RS-06):** `waterService.status` now reports `'curtailed'` for a
  held right whose source availability is below 1 (the transient drought cut) as well as for
  persisted `curtailmentPct > 0`. The observation `waterBudget.remainingLitres` now honours the same
  drought cut and curtailment.
- **Metered volume precision (RS-12):** `volumeMl` and `usedMl` are persisted to whole-litre
  precision (6 decimal ML).

### Notes on RS-02

The report offered two acceptable fixes. The shared tree's domestic-well remediation (DW-01) and a
conserved pure-tenant-farmer contract (PTF-08, leased `irrigated_120` must expose a water service)
require the lazily created implicit allowance to remain for irrigable parcels. The implemented
alternative is therefore: flag the implicit right `implicit: true` so it never mints `waterRights`
NAV, and cap its implied flow below the catalog `domestic_well` reliable flow. A purchased
`river_surface_right` continues to outclass it on capacity (315 LPM vs 47.57 LPM) and does not
require the implicit well at all. Removing the lazy grant outright was rejected because it would
break the domestic-well and pure-tenant-farmer contracts already encoded in the shared tests.

### Golden / reference artifacts

No golden or reference artifacts were regenerated (prohibited for this pass). The RS-04 expiry
predicate, RS-06 observation status/remaining changes, and RS-12 rounding can change any artifact
that snapshots water-right NAV, water-service observations, or irrigation event volumes; those
artifacts should be re-baselined by the standard golden workflow when reached.
