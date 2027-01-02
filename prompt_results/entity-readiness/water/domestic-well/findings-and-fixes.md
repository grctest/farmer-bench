# Findings and fixes

Source-only audit of the `domestic_well` water source, re-derived 2026-12-29 from the current `src/` tree. Evidence class: **source-verified** for every finding; no fixed-seed dispatcher probe was run. Fixed run context: seed `domestic-well-audit-01`, ruleset `standard`, canonical opening (`F-001`, `home_place_40`, 40 ac, `home_yard`), 365-day horizon.

Severity legend: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

## Summary

| ID | Severity | Title | Status |
|---|---|---|---|
| DW-01 | High | Free implicit `home_yard` well bypasses `domestic_well` and mints NAV | open (re-verified) |
| DW-02 | Medium | Well-capacity downgrade allowed by default | open (re-verified) |
| DW-03 | High | Labour `water_round` steals the annual allocation reset stamp | open (new) |
| DW-04 | Medium | `home_yard` setback distances can never breach the settlement gate | open (new) |
| DW-05 | Medium | Several feasibility refusals carry no actionable next tool | open (new) |
| DW-06 | Low | Engine drought curve resolves by source type, mis-curves reclaimed | open (new) |
| DW-07 | Low | Observation `remainingMl` ignores curtailment | open (new) |
| DW-08 | Low | Stage weight multiplies delivered soil depth | open (new) |
| DW-09 | Low | Doc drift: `applyWinteriseCompletion` called integration-owned but live | note |

---

## DW-01 (High) — Free implicit well bypasses the domestic well and outclasses it

**Where:** `src/farmbench/engine/water-rights.ts#ensureFieldWater` → `#parcelSupportsIrrigation` (`home_yard`) → `#defaultRight` (25 ML, no expiry, no cost) + `#defaultWell` (`defaultWellCapacityLpm` = `25e6/(365×1440) = 47.57 LPM`).

**Trace:** `assertIrrigationOrderGates` calls `checkIrrigationFeasibility` with the parcel's `home_yard` features; `ensureFieldWater` lazily creates `WR-F-001` (well, 25 ML, no `expiresYearIndex`) and `WELL-F-001` (47.57 LPM) and, on the first successful order, persists them. `get_water_status` shows the right as held. `scoring.ts#waterRightCapitalCents` then counts `acres × 1,000 = 40,000¢` of `waterRights` NAV for a right that was never bought. The catalog `domestic_well` (138 LPM design, 25 ML/yr, 117,500¢/yr) is strictly dominated: same annual volume, but cost and annual expiry.

**Fix:** make the opening entitlement explicit. Either (a) remove `home_yard` from `parcelSupportsIrrigation` / the lazy grant in `ensureFieldWater`, so a home_yard field must `buy_water_right` `domestic_well`; or (b) keep the implicit allowance but mark it `implicit: true` on `WaterAllocationState` and exclude it from `waterRightCapitalCents`, and cap its capacity at the settled `domestic_well` reliability-adjusted design so it cannot outclass the catalog row. Preferred: (a).

**Regression — positive:** home_yard field with no purchased right → `irrigate_field` returns `NO_WATER_RIGHT` and `buy_water_right sourceId=domestic_well` grants `WR-F-001` with `expiresYearIndex = year + 1`, 138 LPM, 25 ML.
**Regression — negative:** a field whose parcel has no `home_yard`/`irrigation_pivot` and no purchased right stays `NO_WATER_RIGHT`; NAV for a field with no purchased right is 0 in the `waterRights` bucket.

---

## DW-02 (Medium) — Well-capacity downgrade allowed by default

**Where:** `src/farmbench/tools/registry/water.ts#waterToolEntries` → `buy_water_right` (`capacityRegression` branch).

**Trace:** `const capacityRegression = capacityLpm < priorCapacityLpm; if (capacityRegression && input['allowCapacityRegression'] === false) return VALIDATION_ERROR;` — the guard only refuses when the caller *explicitly* passes `false`. Default is allow with a `warnings` entry. Re-verified against the prompt's DW-02 caveat.

**Fix:** invert the default: refuse when `capacityRegression` unless `allowCapacityRegression === true`; include the enabling arg in the refusal payload (it already names `enablingArg`). Add a test that a surface→well downgrade without the opt-in is refused.

**Regression — positive:** field holding a 315 LPM surface right; `buy_water_right sourceId=domestic_well` → `VALIDATION_ERROR` with `enablingArg: allowCapacityRegression`, prior/new capacities, and state unchanged.
**Regression — negative:** same call with `allowCapacityRegression: true` succeeds, echoes `capacityLpm`/`parityBasisLpm`, and posts cash once.

---

## DW-03 (High) — Labour `water_round` steals the annual allocation reset stamp

**Where:** `src/farmbench/engine/water-operations.ts#recordWateringRound` sets `lastIrrigationYearIndex`/`lastIrrigationDay`; `src/farmbench/engine/water-rights.ts#normalizeWater` uses `water.lastIrrigationYearIndex === yearIndex` as the "already reset this year" guard.

**Trace:** `recordWateringRound` (called by `tools/registry/labor.ts:188` for chore kinds `water_round`/`water_rounds`) appends a zero-volume/zero-cost `WATER-ROUND-<year>-<day>-<field>` event and stamps `lastIrrigationYearIndex = clock.yearIndex`. On the first `ensureFieldWater` of that crop year, `normalizeWater` sees the stamp equal to the current year and returns the water state unchanged — so `rights[].usedMl` from the previous year is **not** reset. A field that hit its 25 ML allocation in season 1 reads `remainingMl = 0` in season 2 and beyond; `assertWater` still passes (`usedMl ≤ annualLimitMl`). Repeatability for the entity fails.

**Fix:** separate the annual-reset marker from the watering-round stamp. E.g. add `allocationResetYearIndex` on `WaterState` written only by `normalizeWater`, and have `recordWateringRound`/`applyIrrigateCompletion` write only `lastIrrigationYearIndex`; or simply stop `recordWateringRound` from writing `lastIrrigationYearIndex`/`lastIrrigationDay` (it is an oversight round with no water accounting). Add an invariant that `allocationResetYearIndex` is non-decreasing.

**Regression — positive:** year 0 irrigate to 25 ML; year 1 run `water_round` then irrigate 1 mm → succeeds (usedMl reset to 0 → 0.16 ML).
**Regression — negative:** within one crop year two irrigations sum ≤ 25 ML; the second after the cap returns `WATER_RIGHT_EXCEEDED`.

---

## DW-04 (Medium) — `home_yard` setbacks can never breach

**Where:** `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures` (`home_yard` → water 60, well 45, house 25) vs `#fieldWaterSetbackCheck` (well <30 & >15 mm; water <10 & >20; house <15 & >25); `tools/registry/water.ts` `set_field_setbacks` ignores caller distances.

**Trace:** The only sanctioned path writes 60/45/25 m on `home_yard`, all outside the breach bands; the default opening has distances `undefined` (scenario.ts only applies `setbackDistances` if passed), which yields `setback_unknown` warnings only. The packaging `setback.efficacyFactor = 0.7`, the `setback_breach:*` warnings, and the `community_complaint` escalation after 3 breaches are unreachable for the domestic well's home parcel.

**Fix:** make the home_yard wellhead distance fall inside its own exclusion band (e.g. `distanceToWellM: 20`), or have `set_field_setbacks` accept bounded caller distances (`withFieldSetbacks` already bounds them) instead of echoing them, or compute the well exclusion distance from the well record itself. Add the chosen distance to the observation so the agent can see it.

**Regression — positive:** home_yard field with `distanceToWellM = 20`; `irrigate_field mm=20` succeeds at reduced effective depth (`×0.7`) and warns `setback_breach:irrigation_inside_wellhead_exclusion`; 4th breach records a `community_complaint`.
**Regression — negative:** home_yard field with the same 20 m and `mm=15` → no breach, efficacy 1.

---

## DW-05 (Medium) — Feasibility refusals lack an actionable next tool

**Where:** `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` `data` payloads; `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` returns them verbatim.

**Trace:** `PIPE_BURST_ACTIVE` names `enablingTool: repair_burst_pipe`; `WELL_CAPACITY_EXCEEDED` names `enablingTool: irrigate_field` (the tool that just rejected the call) plus `remedies`; `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` carry no enabling tool. The settlement notice for `NO_WATER_RIGHT` does name `buy_water_right`, so the order-time surface is the weaker one.

**Fix:** add a `nextTool`/`enablingTool` (and for exceeded limits, `remedies`) to each refusal: `NO_WATER_RIGHT → buy_water_right`, `WATER_RIGHT_ACREAGE_EXCEEDED → buy_water_right (renew/expand)`, `WATER_RIGHT_EXCEEDED → wait for next crop year or buy a larger-limit source`, `SOIL_SATURATED → wait for ET/drainage`, `BELOW_WILTING_POINT → plant_crop first`; change `WELL_CAPACITY_EXCEEDED.enablingTool` to `null` or `irrigate_field` with a `splitAcrossDays` remedy spelled out.

**Regression — positive:** empty field without a right → `irrigate_field` returns `NO_WATER_RIGHT` with `enablingTool: buy_water_right`.
**Regression — negative:** a pass within capacity returns `OK` and reports capacity mm.

---

## DW-06 (Low) — Engine drought curve resolves by source type

**Where:** `src/farmbench/engine/water-rights.ts#droughtAvailabilityForSource` → `catalogWaterSourceForType(sourceType)` (first catalog row of the type) with a `1 − 0.25·severity` fallback.

**Trace:** A `reclaimed` right gets the well 25% cut rather than the catalog helper's 10% cut because the catalog has no reclaimed row. A second `well` source row would also silently reuse the first row's reliability cutoff. Today's two-row catalog hides this.

**Fix:** persist the purchased `sourceId` (or the purchased availability curve) on `WaterAllocationState` and resolve drought availability by that id; or pass the catalog row into `wellCapacityMm` instead of a type string.

**Regression — positive:** a reclaimed right gets `1 − 0.1·severity` from both `wellCapacityMm` and `get_water_status`.
**Regression — negative:** a `domestic_well` right gets `1 − 0.25·severity` (0.75 at severity 1).

---

## DW-07 (Low) — Observation `remainingMl` ignores curtailment

**Where:** `src/farmbench/engine/observe-alerts.ts` `fieldDecisionProjection.waterService.remainingMl` = `Math.round((serviceRight.annualLimitMl − serviceRight.usedMl) * 100) / 100`, vs `water-rights.ts#remainingMlForRight` (uses `allocationMl × (1 − curtailmentPct) − usedMl`).

**Fix:** use `remainingMlForRight(serviceRight)` in the projection, as `get_water_status` and `fieldWaterBudgetView` do.

**Regression — positive:** with `curtailmentPct = 20` on a 25 ML right used 1 ML, the observation and `get_water_status` both report 19 ML remaining.
**Regression — negative:** with no curtailment both agree at 24 ML.

---

## DW-08 (Low) — Stage weight multiplies delivered soil depth

**Where:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` → `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor` → `effectiveMm = appliedMm × deliveryFactor`.

**Trace:** `appliedMm` is charged to the right and energy, but `effectiveMm` is what `soil.waterMm` gains. At corn flowering (`stageWeight 1.5`) a 1 mm pass adds 1.5 mm to the soil, i.e. up to 50% more water than was pumped. Energy and permit remain charged for 1 mm.

**Fix:** keep the stage weight on the yield-value/quality channel (`waterQuality`/Ky weighting) rather than on the soil-water volume; soil water should gain `appliedMm × uniformityFactor × setback.efficacyFactor`.

**Regression — positive:** with identical soil and 1 mm pass, corn flowering and emergence both add the same mm to `soil.waterMm`, while the flowering pass produces a higher yield-value score.
**Regression — negative:** a clogged pivot (uniformity 60) still reduces the delivered mm below the applied mm.

---

## DW-09 (Low) — Documentation drift (note, not a defect)

`lat.md`/prose describe `applyWinteriseCompletion` as integration-owned; in the current tree it has two live callers (`crop-completion.ts:1778` and the direct path in `registry-work-orders.ts`). Update the doc wording if doc consistency is in scope; the code is correct.

## Confirmed resolved (do not re-report)

- **WF-02** — `fieldSetbackDistancesFromFeatures`/`withFieldSetbacks` bound distances and `waterSetbackGate` is wired at `tools/registry/community.ts` (`get_drift_risk`).
- **RESOLVED-1/3/5** — burst is an upfront feasibility code; `fieldWaterBudgetView` is advisory-only with a live `get_field_status` reader; capacity clamps are disclosed via the `IRRIGATION_CAPACITY_CLAMPED` notice.
- Caller tariff/capacity overrides are echoed in `ignoredArgs` (never silently applied).
- `fieldWaterBudgetView` and `frostGuardActiveOn` are live readers; `yield.ts#waterStressFactor` and `timing-curves.ts#lodgingLossFactor` are advisory-only with no production settlement caller (confirmed by grep).

## Method

Every finding was derived from reading current source and grepping callers. No runtime probe, no `bun test`, no full check chain, no live provider. Committed artifacts were not used to establish status.

---

## Implementation status (post-remediation, 2027-01-02)

Every finding below is resolved and covered by a regression test. The new regression suite is `tests/unit/entity-readiness/water-domestic-well.test.ts` (10 tests, all passing).

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| DW-01 | High | Implemented and verified | `engine/state/water-state.ts#WaterAllocationState.implicit`; `engine/water-rights.ts#defaultRight`; `engine/scoring.ts#waterRightCapitalCents` | `water-domestic-well.test.ts` DW-01 (implicit right → `waterRights` NAV 0; purchased right → 40,000¢, implicit flag cleared) |
| DW-02 | Medium | Implemented and verified | `tools/registry/water.ts#buy_water_right` (regression only against an existing recorded well; refuses unless `allowCapacityRegression === true`) | `water-domestic-well.test.ts` DW-02; `tests/unit/engine/v3-water-irrigation-fixes.test.ts` "v3 reliable well flow" |
| DW-03 | High | Implemented and verified | `engine/water-operations.ts#recordWateringRound` no longer stamps `lastIrrigationYearIndex`/`lastIrrigationDay` | `water-domestic-well.test.ts` DW-03; `tests/unit/entity-readiness/workers-foreman.test.ts` water round |
| DW-04 | Medium | Implemented and verified | `tools/registry/water.ts#set_field_setbacks` now accepts bounded caller distances (`withFieldSetbacks`); omitted distances still fall back to the parcel catalog | `water-domestic-well.test.ts` DW-04 (20 m wellhead → breach, efficacy 0.7, warning) |
| DW-05 | Medium | Implemented and verified | `engine/water-rights.ts#checkIrrigationFeasibility` payloads now carry `enablingTool` and `remedies`; `WELL_CAPACITY_EXCEEDED.enablingTool` is `null` | `water-domestic-well.test.ts` DW-05 (NO_WATER_RIGHT → `buy_water_right`; saturated → `remedies`) |
| DW-06 | Low | Implemented and verified | `engine/state/water-state.ts#WaterAllocationState.sourceId`; `engine/water-rights.ts#acquireWaterRight`, `#droughtAvailabilityForSource`, `#wellCapacityMm` (new optional `sourceId`); callers in feasibility, settlement, status, budget view and observation; reclaimed type fallback 10% | `water-domestic-well.test.ts` DW-06 (reclaimed 0.9×, domestic_well 0.75× at severity 1) |
| DW-07 | Low | Implemented and verified | `engine/observe-alerts.ts#fieldDecisionProjection` uses `remainingMlForRight` | `water-domestic-well.test.ts` DW-07 (20% curtailment → 19 ML; none → 24 ML) |
| DW-08 | Low | Implemented and verified (already fixed in tree) | `engine/water-rights.ts#applyIrrigateCompletion` `deliveryFactor = uniformityFactor × setback.efficacyFactor` (stage weight no longer scales soil depth) | `tests/unit/agent-readiness-v6-irrigation-water-rights-farmer.test.ts` "IRR-02 VRI and stage weight never mint soil water" (passing) |
| DW-09 | Low | No code change needed | Verified by grep: no "integration-owned" claim for `applyWinteriseCompletion` exists in `lat.md/` or source; the two live callers are correct | grep over `lat.md/*.md` and `src/` |

### Intentional behaviour changes

- The lazily created home-yard well is now flagged `implicit: true` and contributes 0 to the `waterRights` NAV bucket (DW-01). The implicit allowance itself (25 ML/yr, 47.57 LPM) is retained so existing home-yard irrigation keeps working; only purchased rights are capitalised. `acquireWaterRight` now persists the purchased catalog `sourceId` on the right (DW-06).
- `buy_water_right` refuses a capacity downgrade against an existing recorded well unless `allowCapacityRegression: true` is supplied (DW-02).
- `set_field_setbacks` now honours caller-supplied (bounded) distances instead of echoing them in `ignoredArgs` (DW-04).
- `recordWateringRound` no longer writes the annual-reset marker (DW-03).

### Docs updated

- `lat.md/land-water.md`: `wellCapacityMm` now described as source-graded via persisted `sourceId`; note that the implicit allowance carries no `waterRights` NAV; note that a real downgrade is refused by default unless opted in.

### Golden / reference artifacts

Not regenerated (per instructions). The NAV and observation changes (DW-01, DW-07) and the DW-02 refusal semantics can change golden/reference hashes for any artifact that snapshots NAV or the water-service observation; comparability should be re-baselined by the usual golden/reference workflow if those artifacts are refreshed later.
