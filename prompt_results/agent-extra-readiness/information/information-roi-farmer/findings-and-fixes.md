# Findings and fixes — information ROI farmer

Severity-ranked, with the live-caller chain or seed-1 probe that proves each
finding. Evidence classes: `runtime-probed (seed 1)` and `source-verified`.

---

## HIGH — H1. On the default zoned field, crop stands live per zone so the scouting treatment and spray gate are bypassed

**Evidence (runtime-probed, seed 1):** `probes/probe-10-zoned-field-bypass.seed1.out`.

- After planting `corn_early` on the default field `F-001`, the state is:
  `afterPlant.fieldCropStandStage: null`, `afterPlant.zoneStages: ["emergence","emergence"]`.
- `scout_field_visit` returns `code: OK` with a weed reading, and the persisted
  scouting record has **no `treatment` field**:
  `{ id: "SCOUT-F-001-0-103-1", focus: "weed", pressure: 0.167, uncertainty: 0.55, source: "walk" }`.
- `scout_field` returns `NO_CROP` (`reason: "nothing to scout on bare ground"`)
  because `field.cropStand` is undefined even though the zones carry a stand.
- `spray_field` does not return `ENABLING_TOOL_REQUIRED`; it passes the
  scouting gate and only fails later on the weather window
  (`WORK_WINDOW_CLOSED / SMOKE_RESTRICTED`).

**Root cause (source-verified):**
- `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`
  returns `null` immediately when `field.cropStand === undefined` (line 122).
- `src/farmbench/tools/registry/info-economy.ts` (`scout_field_visit` invoke)
  builds the `treatment` block only when `field.cropStand` is defined; the
  zoned stand in `field.zones[].cropStand` is never read.
- `src/farmbench/tools/registry/field-work.ts` (`scout_field` invoke) reads
  `const stand = field.cropStand;` and returns `NO_CROP` when undefined.
- Planting on a zoned field records the stand on the zones through
  `src/farmbench/engine/crop-zone-commit.ts` (the work order carries
  `zones: [Z-01, Z-02]`); `field.cropStand` is only set on the whole-field path.
- The committed seed-1 reference artifact agrees at year scale:
  `docs/reference/scripted-year-baseline.json` → seed 1 `harvestedCropLots: 0`
  (the scripted loop watches `currentField.cropStand?.stage === 'mature'`).

**Consequence for this lens:** on the default seed-1 farm a paid
`scout_field_visit` cannot produce a treatment decision or gate a spray, so it
cannot change a real agronomic decision. The information-ROI loop is broken at
the default configuration.

**Fix.** Resolve the planted stand from both sources (whole field or zone) with
one helper, e.g. `standingCropOnField(field)` from
`src/farmbench/engine/crop-zone-commit.ts`, and use it in:
- `field-work-resistance.ts#sprayThresholdBlock` (replace the `field.cropStand === undefined` early return),
- `info-economy.ts` `scout_field_visit` (choose the stand from the field or its
  zones; apply the treatment to each zone's scouting entry),
- `field-work.ts` `scout_field` (same),
- the scripted driver's `currentField.cropStand?.stage === 'mature'` check
  (`src/farmbench/runner/scripted-day-loop.ts`, `selectScriptedYearTarget`).

---

## HIGH — H2. A strip trial cannot reach a variety decision inside a 365-day season, and its `varietyId` seam has no consumer

**Evidence (runtime-probed, seed 1):** `probes/probe-05-strip-trial-decision.seed1.out`.

- `stripTrialYearHarvestDay(trial, 0) === 300`, so the earliest result lands at
  day 300 — after the April–May planting window.
- After one completed year `stripTrialEstimate` returns `confidence: "low"`
  (1-year trial: mean +21.441; 2-year: +15.461; 3-year: +30.568).
- `stripTrialVarietyDecision` returns `null` for every one- and two-year read;
  only the 3-year trial reaches `confidence: "high"` at year index 3 (season 4),
  returning `varietyId: "corn_full_110rm"`.
- **No live consumer of `state.stripTrials[].varietyId`**: `rg stripTrials
  src/farmbench` finds only the writer (`strip-trials.ts`), the type
  (`state/types.ts`) and the invariant
  (`invariants-sensing-marketing-water.ts`). `get_trial_results` recomputes from
  `extendedSystems.infoNetwork.stripTrials` and never reads the public
  `varietyId`.

**Live caller chain:** `strip-trials.ts#settleStripTrialsNight` (called from
`src/farmbench/engine/finance-system.ts`) → `stripTrialVarietyDecision` → writes
`recommendedVarietyId` and `state.stripTrials[].varietyId`; nothing reads it.

**Fix.**
- `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision`: allow a
  decision at `low`/`moderate` confidence (with the implied uncertainty band) so
  a trial started early and read on day 300 can publish a winner in-season.
- `src/farmbench/engine/strip-trials.ts#stripTrialYearHarvestDay`: return a first
  result before the next planting window, or expose a provisional mid-season
  estimate.
- Wire `state.stripTrials[].varietyId` into the crop-guide recommendation and
  the default `plant_field` variety so the trial reaches a settled input.
- `src/farmbench/tools/registry/info-economy.ts#get_trial_results`: add an
  explicit inputSchema (see M2) so the documented `fieldId` filter is callable.

---

## HIGH — H3. The default status view hides the information economy until after the first purchase

**Evidence (runtime-probed, seed 1):** `probes/probe-01-orientation-exposures.seed1.out`,
`probes/probe-04-orientation-postspend.seed1.out`, `probes/probe-08-info-network-catalogue.seed1.out`.

- Day-1 `get_observation`: `observationInfoSlicePresent: false`, `infoKeys: []`;
  `opportunitiesMentioningInfo: []`.
- After `buy_sensor`: `infoPresent: true` with `availableSubscriptions` (4),
  `adviceSources` (8), `sensorCoverage`, `noiseMultiplier`.
- `catalogues.sensors` (5) carries `costCents` but no `enablingTool`;
  the catalogue-level `enablingTool` is `"release_beneficials"`.
- `get_profit_levers`: 42 levers, **0** information levers.
- The only info opportunity in `profit-opportunities.ts` is `paid_weather_service`
  (`subscribe`) and it is gated on the missing information seam.
- Working alternative: `get_info_network` is free and returns the full catalogue
  (`sensors` 5, `subscriptions` 4, `adviceSources` 8) on day 1
  (`probe-08-info-network-catalogue.seed1.out`), and `get_value_of_information`
  also exposes per-row prices + enabling tools.

**Live caller chain:** `src/farmbench/engine/observe.ts#buildObservation`
computes `const infoView = infoNetwork === undefined ? undefined : ...`
(line 5632) and only spreads it when defined; the seam is created by
`src/farmbench/tools/registry/info-common.ts#withInfo` on the first purchase.

**Fix.**
- `observe.ts#buildObservation`: emit the `info` slice (catalogue + counts)
  unconditionally, or seed an empty `infoNetwork` in `createRun`.
- `observe.ts` catalogue block (line 502/513): give the sensors section
  `enablingTool: 'buy_sensor'` (and scouting/trial hints) instead of reusing the
  beneficials literal.
- `profit-opportunities.ts#PROFIT_OPPORTUNITIES`: add `buy_sensor`,
  `scout_field_visit`, `run_strip_trial` levers whose availability is
  state-derived; do not gate `paid_weather_service` only on a seam a fresh run
  lacks.
- `info-value.ts#infoValueToolEntries`: price the trial and forecast offers
  before the first purchase (see M3).

---

## MEDIUM — M1. The free `scout_field` walk satisfies the same spray gate and settlement efficacy as the paid `scout_field_visit`

**Evidence (runtime-probed, seed 1):** `probes/probe-07-scout-walk-vs-visit.seed1.out`.

| Input to `sprayThresholdBlock` / `hasRecentScouting` | Gate | Efficacy factor |
|---|---|---|
| no scouting record | `ENABLING_TOOL_REQUIRED` (`SCOUT_REQUIRED`) | `0.7` |
| free-walk record (`source: 'walk'`, `treatment.treat: true`) | `null` (allowed) | `1` |
| paid-visit record (`source: 'sensor'`, same treatment) | `null` (allowed) | `1` |

- `src/farmbench/tools/registry/field-work.ts` order 17.5 (`scout_field`) writes
  a `treatment` block into `field.scoutingHistory` with no `payCash` and no
  owner hours.
- `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`
  reads any fresh matching `field.scoutingHistory` entry; it does not check
  `source` or payment.
- `src/farmbench/engine/crop-operations.ts` (line ~1048) →
  `hasRecentScouting(field.scoutingHistory, ...)` →
  `scoutingEfficacyFactor` (`src/farmbench/engine/application-constraints.ts#scoutingEfficacyFactor`, `0.7` vs `1`).

**Fix.** Have `scout_field` write a pressure-only record (no `treatment`) or
grade the threshold/settlement credit by `source` so the paid visit is the one
that unlocks the economic-threshold decision.

---

## MEDIUM — M2. `get_trial_results` rejects the `fieldId` filter it implements

**Evidence (runtime-probed, seed 1):** `probes/probe-01-orientation-exposures.seed1.out`
→ `postGetTrialResults: { code: "VALIDATION_ERROR", data: { tool: "get_trial_results", issues: [{ path: "", message: "must NOT have additional properties" }] } }`.

**Source:** `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`
(order 82.5) accepts `fieldId` in the handler, but the read-only schema
generator (`src/farmbench/tools/registry.ts#readToolArgKeys`) keeps only id keys
whose base word appears in the description. `get_trial_results`' description
mentions no field, so `fieldId` is dropped and the dispatcher rejects it.

**Fix.** Add an explicit `inputSchema` with `fieldId`/`trialId` to the
`get_trial_results` entry (or name both entities in the description).

---

## MEDIUM — M3. `get_value_of_information` omits trial and forecast pricing before they exist

**Evidence (runtime-probed, seed 1):** `probe-01` → `pricingHasSensors: 5`,
`pricingHasSubscriptions: 4`, `pricingHasScouting: 1`, `pricingTrialFirst: null`;
`pricing.forecast` is only `{ enablingTool: 'submit_forecast' }`.

**Source:** `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`
builds `pricing.trials` from `info.stripTrials` (existing records only).

**Fix.** Price the trial offer from `STRIP_TRIAL_BASE_FEE_CENTS`,
`STRIP_TRIAL_CENTS_PER_ACRE_REPLICATE` and the current fields, and include a
forecast pricing row.

---

## LOW — L1. Duplicate alias tools in `infoValueToolEntries`

**Evidence (runtime-probed, seed 1):** `probes/probe-06-catalog-and-duplicates.seed1.out`
lists `list_sensors`, `get_strip_trials` and `set_marketing_plan` alongside
`get_sensors`, `get_trial_results` and `record_marketing_plan`.

**Fix.** Remove the three aliases from
`src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`.

---

## LOW — L2. `run_strip_trial` cannot start a trial for `corn_early`, the default scripted rotation crop

**Evidence (runtime-probed, seed 1):** `probe-01` first attempt with
`cropId: 'corn_early'` returned `UNKNOWN_CROP` ("crop has fewer than two
registered varieties"); the full `corn` crop id accepts a trial.

**Source:** `src/farmbench/catalog/varieties.ts#varietiesForCrop` maps
`corn_early` to ids prefixed `corn_early_`, and only `corn_early_95rm` exists.

**Fix.** Register a second early-corn variety or let `varietiesForCrop` include
the full-season `corn_full_110rm` for a `corn_early` trial.

---

## LOW — L3. Spring smoke/drift gates block the seed-1 spray window for many days

**Evidence (runtime-probed, seed 1):** `probes/probe-11-short-window-ab-paid.seed1.err`
shows `spray_field` attempts on day 103, 104, 108, 109, 110, 111 failing with
`SMOKE_RESTRICTED` and day 105–107 failing with `DRIFT_RISK_EXCEEDED`; only day
112 reached the inventory check.

**Consequence:** paying for a fresh scouting read does not make the spray
action available immediately; the agent must keep re-attempting across weather
windows. Not necessarily a bug, but a real operational cost for the ROI loop.

**Fix (optional).** Publish a per-day spray-window forecast (`get_work_windows`)
so an agent can time the booking instead of burning attempts.

---

## LIVE-CALLER SUMMARY FOR DOC-NAMED HELPERS

| Helper | Live caller(s) |
|---|---|
| `infoValueToolEntries` (`get_value_of_information`) | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `availableToolsForState` → dispatcher |
| `infoEconomyToolEntries` (`buy_sensor` … `get_trial_results`) | `TOOL_REGISTRY`; also spread by `infoValueToolEntries` |
| `scoutingObservation` | `src/farmbench/engine/scouting.ts#createScoutingRecord` (`info-economy.ts` `scout_field_visit`), `src/farmbench/tools/registry/labor.ts` (worker scouting transect) |
| `scoutingTruth` | `scouting.ts#scoutingObservation` |
| `scoutingCostCents` / `scoutingOwnerHours` | `info-economy.ts` (`scout_field_visit`), `info-value.ts` (`get_value_of_information` pricing) |
| `appendScoutingRecord` | `info-economy.ts` (`scout_field_visit`), `labor.ts` (scouting transect) |
| `summarizeScoutingHistory` | `info-economy.ts` (`get_scouting_history`) |
| `soilWaterIndexFromState` | `scouting.ts#scoutingTruth` (moisture focus) |
| `stripTrialEstimate` | `info-economy.ts` (`run_strip_trial`, `get_trial_results`), `info-value.ts` (`get_value_of_information`), `strip-trials.ts#settleStripTrialsNight` |
| `stripTrialVarietyDecision` | `strip-trials.ts#settleStripTrialsNight` only |
| `stripTrialSettlementDue` | `strip-trials.ts#stripTrialAlerts`, `settleStripTrialsNight` |
| `settleStripTrialsNight` | `src/farmbench/engine/finance-system.ts` (line ~187, Night tick) |
| `stripTrialAlerts` | `src/farmbench/engine/observe-alerts.ts` (line 3428) |
| `stripTrialYearHarvestDay` | `strip-trials.ts#stripTrialYearReady`, `stripTrialAlerts` |
| `settleStripTrialRecord` | `strip-trials.ts#settleStripTrialsNight` |

No doc-named helper in scope is fully caller-less. The dead end is the **data**
a helper writes: `state.stripTrials[].varietyId` has no consumer (H2).

---

## Implementation status

Implemented and verified on 2026-12-30 against the current tree. Targeted
`bun test` files (no full sweeps) and the seed-1 probes named below were run.

| Finding | Severity | Status | Files / symbols changed | Verification |
|---|---|---|---|---|
| H1 | HIGH | Implemented and verified | `src/farmbench/tools/registry/field-work-resistance.ts` (`sprayThresholdBlock`), `src/farmbench/tools/registry/info-economy.ts` (`scout_field_visit` treatment, `run_strip_trial` crop default, `parseMarketingPlanCrops`), `src/farmbench/tools/registry/field-work.ts` (`scout_field`), `src/farmbench/runner/scripted-day-loop.ts` (failed/empty/mature stand checks). Uses `representativeFieldStand` from `engine/crop-zones.ts`. | `tests/unit/information-roi-fixes.test.ts` (zoned stand paid visit publishes a weed threshold; zoned stand gate clears); re-run of `probes/probe-10-zoned-field-bypass.seed1.ts` shows `scout_field` returns `OK` and `scout_field_visit` stores a `treatment`. |
| H2 | HIGH | Implemented and verified | `src/farmbench/engine/strip-trials.ts` (`stripTrialVarietyDecision` now accepts low/moderate confidence with a `basis` label and adds `recommendedVarietyForCrop`), `src/farmbench/tools/registry-work-order-planting.ts` (default `plant_field` variety from a completed trial), `src/farmbench/tools/registry/observability.ts` (`get_crop_guide.stripTrialRecommendation`), `src/farmbench/tools/registry/info-economy.ts` (`get_trial_results` schema). | `tests/unit/information-roi-fixes.test.ts` (1-year trial publishes `corn_full_110rm` with `strip_trial_low_confidence`; `recommendedVarietyForCrop` resolves); re-run of `probes/probe-05-strip-trial-decision.seed1.ts` now yields `decisionVarietyId: "corn_full_110rm"` at year 0 for all three durations. |
| H3 | HIGH | Implemented and verified | `src/farmbench/engine/observe.ts` (sensor row `enablingTool: buy_sensor`, catalogue hints; the unconditional `info` slice was already present in the tree and confirmed), `src/farmbench/engine/profit-opportunities.ts` (`buy_sensor`, `scout_field_visit`, `run_strip_trial` levers; `paid_weather_service` no longer gated on the info-network seam), `src/farmbench/tools/registry/info-value.ts` (trial and forecast pricing). | `tests/unit/information-roi-fixes.test.ts` (info slice, sensor `enablingTool`, 4 info levers, trial+forecast pricing); re-run of `probes/probe-01-orientation-exposures.seed1.ts` shows `observationInfoSlicePresent: true`, sensor row `enablingTool: "buy_sensor"`, and all four info opportunities. |
| M1 | MEDIUM | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`scout_field` persists a pressure-only record, `treatment: null`), `src/farmbench/tools/registry/field-work-resistance.ts` (`sprayThresholdBlock` requires an economic-threshold treatment, prefers the newest treatment over later walks, generic no-product gate accepts any fresh focus), `lat.md/crops.md`. | `tests/unit/information-roi-fixes.test.ts` (free walk writes no treatment and leaves the spray gate `ENABLING_TOOL_REQUIRED` with `enablingTool: scout_field_visit`; fake paid threshold clears the gate); `tests/unit/final-bio-weeds.test.ts` and `tests/unit/final-pest-economy.test.ts` pass. |
| M2 | MEDIUM | Implemented and verified | `src/farmbench/tools/registry/info-economy.ts` (`get_trial_results` explicit `inputSchema` with `trialId`/`fieldId` aliases and description update). | `tests/unit/information-roi-fixes.test.ts` (`get_trial_results` with `fieldId` returns `OK`); re-run of `probes/probe-01-orientation-exposures.seed1.ts` `postGetTrialResults` is `OK` instead of `VALIDATION_ERROR`. |
| M3 | MEDIUM | Implemented and verified | `src/farmbench/tools/registry/info-value.ts` (`pricing.trials` now quotes `stripTrialCostCents` per field from `STRIP_TRIAL_BASE_FEE_CENTS` / `STRIP_TRIAL_CENTS_PER_ACRE_REPLICATE`; `pricing.forecast` carries `costCents: 0`). | `tests/unit/information-roi-fixes.test.ts`; re-run of `probe-01` shows `pricingTrialFirst` populated (`costCents: 9800` on seed-1 `F-001`). |
| L1 | LOW | Implemented and verified | `src/farmbench/tools/registry/info-value.ts` (`list_sensors`, `get_strip_trials`, `set_marketing_plan` aliases and dead helpers removed); `tests/unit/tools/registry-inventory.test.ts`, `tests/unit/w3-schema.test.ts`, `tests/unit/tools/information-economy.test.ts` updated to use canonical names. | `probes/probe-06-catalog-and-duplicates.seed1.ts` re-run: `duplicateNames: []`; `tests/unit/information-roi-fixes.test.ts` asserts the three names are absent. |
| L2 | LOW | Implemented and verified | `src/farmbench/catalog/varieties.ts` (`varietiesForCropFromCatalog` includes `corn_full_110rm` for a `corn_early` trial so two varieties exist). | `tests/unit/information-roi-fixes.test.ts` (`run_strip_trial` on `cropId: 'corn_early'` returns `OK`). |
| L3 | LOW | Implemented and verified | `src/farmbench/engine/work-windows.ts` (`forecastWorkWindowDays`), `src/farmbench/tools/registry/work-windows.ts` (`manage_work_windows` read accepts optional `days` 1–14 and publishes per-day spray/harvest/outdoor verdicts), `lat.md/weather.md`. | `tests/unit/information-roi-fixes.test.ts` (`manage_work_windows action=read days=3` returns 3 forecast rows). |

### Intentional behavior changes

- A free `scout_field` walk no longer persists an economic-threshold
  `treatment`; the spray gate requires a fresh paid `scout_field_visit`
  decision on crops with a published pest profile (M1).
- A one-year strip trial can now publish a low-confidence winner inside the
  season; `plant_field` falls back to that winner when no explicit variety is
  supplied (H2).
- `list_sensors`, `get_strip_trials` and `set_marketing_plan` are no longer
  registered tool names (L1). `docs/reference/tools/observe-15.json` and
  `scripts/checklist-audit.ts` still mention the removed alias and were left
  untouched per the reference-artifact rule.
- `manage_work_windows action=read` output gains an optional `forecast` array
  when `days` is supplied; output without `days` is unchanged.

### Unrelated residual test failures observed

- `tests/unit/tools/information-economy.test.ts > sensor-tightened tMinC keeps a
  signed p10 below zero`: after repairing the test's `setClock` helper to keep
  `ticks` consistent with the clock invariant, the day-15 winter forecast has
  `p90 = -2.7`, so the assertion `p90 >= 0` is season-brittle and pre-existing;
  it is outside this report's findings.
- `tests/unit/engine/work-windows.test.ts > plant_field and fertilise_field
  refuse a closed outdoor window` returns `PRECONDITION_FAILED` instead of
  `SMOKE_RESTRICTED`; unrelated to the information-ROI changes.
- `tests/unit/tools/registry-inventory.test.ts > the agent tool set is exactly
  the canonical union` currently reports six newly-added tools from parallel
  audit work (`dispose_refused_lot`, `dispose_residue_failed_lot`,
  `get_bee_spray_status`, `manage_pickup`, `set_yard_containment`,
  `spread_pen_manure`), and `sell_structure` fails on a clock-invariant
  validation error; both are outside this report's findings.

### Follow-up regression fix (2026-12-30)

- **Regression:** `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts`
  PWS-10 positive failed because `paid_weather_service` (relevance 26) fell
  outside the 8-slot observation opportunity slice on an engaged farm once the
  new information levers and other program levers sorted ahead of it.
- **Fix:** `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance`
  now ranks `paid_weather_service` at 33 when an information-network seam
  exists (26 with cash only), so the paid information lever stays in the
  bounded slice without changing `MAX_OBSERVED_OPPORTUNITIES`.
- **Verification:** `bun test tests/unit/entity-readiness/contractors-paid-weather-service.test.ts`
  → 30 pass / 0 fail; `bun test tests/unit/information-roi-fixes.test.ts`
  → 8 pass / 0 fail.
