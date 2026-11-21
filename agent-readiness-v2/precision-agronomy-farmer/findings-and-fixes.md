# Findings and fixes — precision-agronomy farmer (v2)

Severity-ranked re-analysis of all v1 findings plus new ones. Every status was re-derived from current source and a fixed-seed (`1`) dispatcher probe this session; v1 line numbers were not trusted. Probes: `probe-precision-agronomy-farmer.ts`, `probe-pa-profit.ts`, `probe-pa-noise2.ts` (written to `/tmp/opencode/`, run with `/workspace/.tools/bun`). Fix locations use current symbols/lines.

## Severity summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| PA-2 | Critical | STILL OPEN | `variable_rate_apply` requires realism `field.zones`; fails under default `standard` |
| PA-1 | Critical | FIXED | `get_advice` published hidden truth |
| PA-3 | High | PARTIALLY FIXED | Imagery prescription zone requirement undiscoverable at failure |
| PA-4 | High | STILL OPEN | `get_management_zones` reads realism seam, reports zero zones |
| PA-5 | High | STILL OPEN | Per-zone VRI averaged to a whole-field scalar |
| PA-6 | High | STILL OPEN | Scout-only wildlife seam applies unmitigated damage; alerts stale/nameless |
| PA-7 | High | STILL OPEN | No positive information ROI on seed 1 |
| PA-8 | High | FIXED | `scout_field` returned free, un-noised pest truth |
| PA-9 | High | STILL OPEN | Pest thresholds/resistance advisory-only; spray ungated |
| PA-10 | Medium | STILL OPEN | Label checks mostly non-blocking |
| PA-11 | Medium | FIXED | Schemas collapse to `['action']` |
| PA-12 | Medium | PARTIALLY FIXED | Alerts late and not actionable |
| PA-13 | Medium | STILL OPEN | Strip-trial estimate report-only / out of horizon |
| PA-14 | Medium | STILL OPEN | Soil-test nitrate credit never changes soil |
| PA-15 | Medium | STILL OPEN | Variable-rate commit functions uncalled |
| PA-16 | Medium | STILL OPEN | `schedule_fertigation` partial commit; not variable-rate |
| PA-17 | Medium | PARTIALLY FIXED | Advice-quality helpers dead; sensors ignored by `scout_field` |
| PA-18 | Medium | STILL OPEN | Mail routing notice-only |
| PA-19 | Medium | STILL OPEN | `get_climate` empty under `standard` |
| PA-20 | Medium | STILL OPEN | Moisture scouting ignores climate |
| NEW-1 | Medium | STILL OPEN | NAV has no sensor/automation capital bucket |
| NEW-2 | Medium | STILL OPEN | `get_zone_detail` unusable for management zones under `standard` |

---

## PA-2 — `variable_rate_apply` unusable under `standard` (Critical, STILL OPEN)

**v1 status:** Critical, open. **Current status:** STILL OPEN — re-confirmed by probe.

**Evidence:** After a `precision_grid` soil test created management zones Z1/Z2/Z3, `variable_rate_apply({fieldId:'F-001', zoneRates:[{zoneId:'Z1',...},{zoneId:'Z2',...},{zoneId:'Z3',...}]})` returned all three `ZONE_NOT_FOUND`, `summary {ok:0, failed:3}`. Cause: the handler validates `zoneId` against `(scopeField.zones ?? [])` at `src/farmbench/tools/registry/observability.ts:506-533`. `standard` runs have no `field.zones`, and the soil-test handler writes only `managementZones` + `prescriptions` (`src/farmbench/tools/registry/field-work.ts:643-666`). No v1-proposed change landed in this handler. The fallback schema is still generated rather than a hand-written typed `zoneRates[]`.

**Fix:** in `variable_rate_apply`, validate against `scopeField.zones ?? scopeField.managementZones ?? []` (`observability.ts:522-524`) and route plans through `applyVariableRateToField(...,'standard')` (`src/farmbench/engine/soil-variable-rate.ts:561-582`). Add a hand-written `inputSchema` with `zoneRates[] = {zoneId, productId, ratePerAcre>0}`. Add a regression: a precision-grid soil test followed by `variable_rate_apply` on Z1 succeeds under `standard`.

## PA-1 — Hidden-truth leak in `get_advice` (Critical, FIXED)

**v1 status:** Critical, open. **Current status:** FIXED since v1 — verified.

**Evidence:** `get_advice` builds `adviceObservation(source.id, truth, noise)` and immediately destructures out the hidden truth: `const { truth: _hiddenTruth, ...publishedObservation } = observation; void _hiddenTruth;` (`src/farmbench/tools/registry/info-advice.ts:184-186`), returning `observation: publishedObservation` (`:250`). Probe `ADVICE_DATA_KEYS` had no `truth`; `ADVICE_OBS_KEYS = ["sourceId","kind","value","error","accuracy","bias","conflictOfInterest"]`. `lat.md/information-programs.md#Advice and rumours` now documents the omission. `implementation-status.md#Hidden truth no longer leaks` and `tests/unit/tools/wave-c-integrity.test.ts` back this.

**Residual (minor):** `observation.error` (absolute error vs truth) is still published; it is not raw truth but leaks its magnitude. Optional follow-up: round/omit `error` in `info-advice.ts:184-186` and add a full-observability envelope regression.

## PA-3 — Imagery prescription zone requirement undiscoverable (High, PARTIALLY FIXED)

**v1 status:** Critical, open. **Current status:** PARTIALLY FIXED.

**Evidence:** `applyImageryPrescription` still returns `{ok:false,code:'PRECONDITION_FAILED'}` when `field.managementZones` is empty (`src/farmbench/engine/imagery.ts:226-227`) with no `enablingTool`/`NO_MANAGEMENT_ZONES` payload. Improvement: the tool description now says "Rejected when no management zones exist" (`src/farmbench/tools/registry/imagery.ts:56-57`). The prerequisite (`soil_test {samplingMode:'precision_grid'}`, the only zone creator at `field-work.ts:643-666`) is still not named at failure time. Once zones exist the tool works: probe returned OK (cost 4,500¢) and wrote VRI multipliers.

**Fix:** return `NO_MANAGEMENT_ZONES` with `data.enablingTool='soil_test'`, `data.args={samplingMode:'precision_grid'}` at `imagery.ts:226-227`; mirror the prerequisite in the tool description and `lat.md/crops.md#Precision imagery and decision support`.

## PA-4 — `get_management_zones` reads the wrong seam (High, STILL OPEN)

**v1 status:** High, open. **Current status:** STILL OPEN — probe-confirmed.

**Evidence:** Probe: field carries `managementZones=[Z1,Z2,Z3]` and 6 prescriptions, but `get_management_zones` returned `zoneCount:0, zones:[]`. It delegates to `describeFieldZones` (`src/farmbench/tools/registry/advanced-systems.ts:1496`), which reads only `field.zones ?? []` (`src/farmbench/engine/field-zones.ts:450-469`). No fallback to `managementZones` was added.

**Fix:** in `describeFieldZones`, merge `field.managementZones` into returned rows when `field.zones` is empty, labelling the source; or give `get_management_zones` its own reader reporting both seams.

## PA-5 — Per-zone VRI averaged away (High, STILL OPEN)

**v1 status:** High, open. **Current status:** STILL OPEN.

**Evidence:** `variableIrrigationFactor` reduces all per-zone factors to a clamped mean (`src/farmbench/engine/variable-irrigation.ts:19-26`), and the file comment explicitly says "irrigation settlement uses the mean multiplier … without inventing zone-level soil truth". `setVariableIrrigation` now at least validates zone ids against `managementZones` (`:40-52`) — a minor improvement — but settlement still has no per-zone water state. `lat.md/crops.md#Precision imagery and decision support` still claims per-zone multipliers.

**Fix:** store a per-zone water adjustment on the field seam and apply it in `src/farmbench/engine/crop-zones.ts`, or rename the helper to `wholeFieldIrrigationFactor` and correct `lat.md/crops.md:71-73` / `lat.md/land-water.md:57`.

## PA-6 — Wildlife scouting creates unmitigated damage and stale alerts (High, STILL OPEN)

**v1 status:** High, open. **Current status:** STILL OPEN (with partial hygiene improvements).

**Evidence:** `wildlifeFieldFactor` returns 1 only when the seam is absent; `scout_wildlife` creates the seam (no controls) via `recordWildlifeObservation` (`src/farmbench/tools/registry/wildlife.ts:59-64`). With `controls: []`, `bestSuppression` stays 1 and full seeded pressure becomes damage (`src/farmbench/engine/wildlife.ts:237-269`). Improvements since v1: scouting now charges a fee and posts a ledger entry (`wildlife.ts:42-80`), and observations are noisy (`:190-203`). Alerts still use `records.at(-1)` regardless of age and name no tool (`#wildlifeAlerts`); `crop_damage` is declared but never emitted (`src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS`).

**Fix:** return factor 1 when `controls.length === 0`; skip stale observations and name `install_wildlife_control`/`scout_wildlife` in alerts; emit a `crop_damage` complaint from high observed pressure.

## PA-7 — No information ROI on seed 1 (High, STILL OPEN)

**v1 status:** High, open. **Current status:** STILL OPEN — re-measured this session (numbers moved slightly, conclusion unchanged).

**Evidence:** `probe-pa-profit.ts` four-way seed-1 comparison: full-info profit −6,142,343¢ / NAV 21,343,657¢ / 752 bu; baseline −5,542,886¢ / 21,943,114¢ / 891 bu; `deltaProfit = deltaNav = −599,457¢`. Removing wildlife (`−5,931,843¢`) or irrigation (`−6,125,023¢`) did not recover yield (752 bu in all info variants). `README.md:3-7` and `lat.md/validity-evidence.md#Baselines` document uncalibrated economics; no profitability floor exists (`implementation-status.md:181-184`).

**Fix:** wire the live yield channels (PA-5/13/14/15) and calibrate beneficial/wildlife damage so a paid intervention suppresses a real loss; add a validity regression failing closed when information never yields a positive effect across seeds.

## PA-8 — `scout_field` gave free hidden truth (High, FIXED)

**v1 status:** High, open. **Current status:** FIXED since v1 — verified in source.

**Evidence:** `scout_field` now publishes seeded ±12% noised values: `noiseFor(key)` uses `uniform(scoutSeed,'agronomy.pest',day,`${fieldId}:${key}`,0)` applied to weeds/insects/disease and quality (`src/farmbench/tools/registry/field-work.ts:440-467`), returned at `:501-525`; no raw `pestPressureComponents` vector in `data`. Probe on bare ground returned `NO_CROP` correctly. `implementation-status.md#Hidden truth no longer leaks` and `tests/unit/tools/wave-c-integrity.test.ts` cover it.

**Residual:** the free read posts no cash/owner hours; acceptable for truth-hygiene, but the paid `scout_field_visit` differentiates only by tighter noise and a stored record.

## PA-9 — Pest thresholds/resistance advisory-only / dead (High, STILL OPEN)

**v1 status:** High, open. **Current status:** STILL OPEN.

**Evidence:** `pestTreatmentDecision` is called only at `src/farmbench/tools/registry/field-work.ts:1298` (scout advice), never in spray work-order creation. `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:552`) and `economicThresholdPressure` (`:387`) have no callers. `fieldPestQuality` uses a pressure proxy, not stored `resistanceByMoa`.

**Fix:** gate spray booking on the decision/above-threshold scouting; feed stored resistance into `fieldPestQuality`; wire the trajectory into season rollover, or correct `lat.md/precision-agronomy.md#Pest pressure`.

## PA-10 — Label checks mostly non-blocking (Medium, STILL OPEN)

**v1 status:** Medium, open. **Current status:** STILL OPEN.

**Evidence:** `src/farmbench/tools/registry-work-orders.ts:1080-1081` still comments that label checks are "recorded, never blocking"; only `BLOCKING_LABEL_REASONS = {PHI,REI,PLANT_BACK,BUFFER}` block, using agent-supplied context (`src/farmbench/tools/work-order-label-checks.ts:224-229`).

**Fix:** derive legal context from state; block on every `checkApplicationLabel` reason or document the BOOK/BLOCK split with an actionable notice.

## PA-11 — Schemas collapse to `['action']` (Medium, FIXED)

**v1 status:** Medium, open. **Current status:** FIXED since v1 — verified.

**Evidence:** `fallbackArgKeysFor` merges a curated `COMMON_TOOL_ARG_KEYS` into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:24,145-149`); `registry.ts` uses it for schema generation and validation (`src/farmbench/tools/registry.ts:228,310`). Probe: `get_wildlife_status` with only a nonsense key reached its handler (`UNKNOWN_FIELD`, i.e. it parsed arguments and ran), `get_imagery_status`/`get_strip_trials`/`get_climate` were callable; `variable_rate_apply` accepted `zoneRates`. `implementation-status.md#Provider-facing schema fallbacks` and `tests/unit/tools/wave-a-schema-fallbacks.test.ts` back this.

**Residual:** `variable_rate_apply` still uses a generated rather than a hand-written typed schema — tied to PA-2's fix.

## PA-12 — Alerts late and not actionable (Medium, PARTIALLY FIXED)

**v1 status:** Medium, open. **Current status:** PARTIALLY FIXED.

**Evidence:** Improvements: observation projects up to four opportunities with `id/tool/label/requires` (`src/farmbench/engine/observe.ts:841`; probe `OPP_KEYS` confirms), named deadlines on a 60-day horizon (`:714-726`), and machine-breakdown/weather work-order alerts naming `repair_machine`/`activate_work_order` (`:646-657`). Still open: probe `ALERT_KEYS = []` and all four day-6 alerts were bare "Unrouted letter: …"; imagery/consultation/letters/wildlife alerts still lack an enabling-tool field (`src/farmbench/engine/imagery.ts#imageryAlerts`, `consultation.ts#consultationAlerts`, `letters.ts#lettersAlerts`, `wildlife.ts#wildlifeAlerts`), and `AlertObservation` has no action field.

**Fix:** add `enabledTool` to `AlertObservation`; surface imagery staleness before expiry, letters before due day, and wildlife with an observation-age cutoff; add a scouting alert from `lastScouted`.

## PA-13 — Strip trials report-only / out of horizon (Medium, STILL OPEN)

**v1 status:** Medium, open. **Current status:** STILL OPEN — probe-confirmed.

**Evidence:** After `run_strip_trial` (cost 9,800¢, 3 owner hours), `get_trial_results`/`get_strip_trials` returned `annualMeanDifference:null`, `results:[]`, `completedYears:0`, `confidence:"none"`. `toStripTrialState` freezes running/zero (`src/farmbench/tools/registry/info-records.ts:98-114`); `stripTrialEstimate` has only read-tool callers (`info-economy.ts:877,912`, `info-value.ts:104-106`) and no night settlement.

**Fix:** settle at the `durationYears` boundary in a night tick; expose the estimate in `get_trial_results`; have planting/variety selection consume `annualMeanDifference`, or add a one-year result type fitting the scored horizon.

## PA-14 — Nitrate credit advisory-only (Medium, STILL OPEN)

**v1 status:** Medium, open. **Current status:** STILL OPEN.

**Evidence:** `soilTestNitrateCredit` is read only by `src/farmbench/tools/registry/observe.ts:640,806`; `createSoilTestRecord` leaves soil N unchanged (`src/farmbench/engine/soil-test.ts#createSoilTestRecord`); the helper is at `:453`.

**Fix:** apply `creditedKgHa` to `field.soil.nitrateNitrogenKgHa` via `applyNutrientFlux`, once per test id, in the `soil_test` handler (`field-work.ts:647-669`), or relabel the credit as advisory in `lat.md/precision-agronomy.md#Soil testing`.

## PA-15 — Variable-rate commit functions uncalled (Medium, STILL OPEN)

**v1 status:** Medium, open. **Current status:** STILL OPEN.

**Evidence:** `applyVariableRateToField`/`persistVariableRateToField` exist with a `standard` mode (`src/farmbench/engine/soil-variable-rate.ts:561-599`) but have no tool callers; `variable_rate_apply` persists its own prescriptions (`observability.ts:585-630`). `limeRecommendationTonsPerAcre` (`:153`) is only re-exported (`src/farmbench/engine/soil.ts:1063-1071`).

**Fix:** call `persistVariableRateToField(...,'standard')` from the precision-grid soil-test path; feed `appliedRateKgHa` to the fertilizer work order; use the lime recommendation as the `apply_lime` default; expose `prescriptionRatesByZone`.

## PA-16 — `schedule_fertigation` partial commit / not variable-rate (Medium, STILL OPEN)

**v1 status:** Medium, open. **Current status:** STILL OPEN.

**Evidence:** Handler books irrigation then fertilizer and returns surviving state on fertilizer failure (`src/farmbench/tools/registry/crop-animal-expansion.ts:269-301`); probe with an un-inventoried product returned `INSUFFICIENT_INVENTORY`. Both orders are plain mm/rate, not per-zone.

**Fix:** validate inventory/capacity/zones for both orders before persisting either; create both in one transition; add an optional `zoneRates[]` routed through `applyVariableRateToField`.

## PA-17 — Advice-quality helpers dead; sensors ignored by `scout_field` (Medium, PARTIALLY FIXED)

**v1 status:** Medium, open. **Current status:** PARTIALLY FIXED.

**Evidence:** Fixed: `get_advice` now folds sensor and subscription multipliers into `fidelityMultiplier` (`src/farmbench/tools/registry/info-advice.ts:151-165`); probe showed fidelity/error falling from 1.0/59.4 to 0.65/20.89 with matching hardware. `knowledgeFlagReduction` is called in `adjustedRiskRate` (`info-network.ts:486`). Still open: `adviceBiasScore`/`adviceConflictDiscount` are export-only (`info-network.ts:320,328`; re-exported `public/engine.ts:276-277`) with no callers; `scout_field` uses a fixed ±12% noise and accepts no `noiseMultiplier` (`field-work.ts:440-452`), so sensors tighten only paid scouting/advice/forecast.

**Fix:** fold bias/conflict into `fidelityMultiplier`; apply sensor/scouting-subscription multipliers to `scout_field`; or correct `lat.md/information-programs.md#Advice and rumours`.

## PA-18 — Mail routing notice-only (Medium, STILL OPEN)

**v1 status:** Medium, open. **Current status:** STILL OPEN.

**Evidence:** `routeLetter` writes `routedTo`, clears `flagged`, returns the record — no tool dispatch (`src/farmbench/engine/letters.ts:235-254`). Probe alerts remained "Unrouted letter: …". `lat.md/information-programs.md#Physical letters and light triage` still claims routing invokes an existing tool.

**Fix:** dispatch `requiredAction` through the dispatcher in the route handler, or reword the doc to "records routing intent only".

## PA-19 — `get_climate` empty under `standard` (Medium, STILL OPEN)

**v1 status:** Medium, open. **Current status:** STILL OPEN — probe-confirmed.

**Evidence:** Probe returned `{regime:null, history:[], definition:null}` under `standard`; no tool activates a regime (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`).

**Fix:** report the neutral case explicitly, or add a `set_climate_regime` tool gated to `standard` if climate is a purchasable information product.

## PA-20 — Moisture scouting ignores climate (Medium, STILL OPEN)

**v1 status:** Medium, open. **Current status:** STILL OPEN.

**Evidence:** `scoutingTruth` accepts `climate` (`src/farmbench/engine/scouting.ts:57,106`) but `createScoutingRecord`'s input has no climate field and passes none to `scoutingObservation` (`:229-249`).

**Fix:** thread `state.climate` from the tick context through `createScoutingRecord` → `scoutingObservation` → `scoutingTruth`.

---

## NEW-1 — NAV has no sensor/automation capital bucket (Medium, STILL OPEN)

**Description:** Information hardware has no asset value at scoring. `NavBreakdown` enumerates cash, inventory, machinery, structures, livestock, apiary, growingCrops, perennialStands, land, receivables, prepaidExpenses, coopEquity, termLoanDebt, debt, obligations, total — no sensors or automation assets (`src/farmbench/engine/scoring.ts:26-43`; `computeDetailedNav` at `:752-763` only adds zone/lot/head lines). A soil probe's 2,400¢ and an imagery subscription's 42,000¢ are pure cash costs. This is why an information strategy can only lose NAV in scoring unless it changes yield, and it amplifies PA-7.

**Fix:** add `sensors`/`automationAssets` buckets to `NavBreakdown`, `computeNav` and the haircut buckets with a documented residual schedule; add a reconciliation regression. This needs a valuation policy decision (external data), like the other calibration work.

## NEW-2 — `get_zone_detail` unusable for management zones under `standard` (Medium, STILL OPEN)

**Description:** Orientation cannot inspect the zones the agent just paid a soil test to create. Probe `get_zone_detail({fieldId:'F-001',zoneId:'Z1'})` → `ZONE_NOT_FOUND`; the reader validates against `field.zones` (`src/farmbench/tools/registry/observability.ts:183`), which is absent under `standard`. This is the read-side twin of PA-4/PA-2 and should be fixed in the same change.

**Fix:** make `get_zone_detail` accept a management-zone id when `field.zones` is empty, reusing the same merged zone rows as the PA-4 fix.

---

## Cross-cutting fixes already landed (verified, not re-litigated)

These were open or absent in v1 but are confirmed fixed this session; they are not new findings:

- **Work-order recovery alerts** name `repair_machine`/`activate_work_order` (`src/farmbench/engine/observe.ts:655-657`; F4).
- **Observation opportunities** carry `id/tool/label/requires`; named deadlines on a 60-day horizon (`observe.ts:841,714-726`; Wave A).
- **Provider schemas** merge common argument keys into every fallback (`src/farmbench/tools/input-schema-fallbacks.ts:24,145-149`; Wave A).
- **Text prompt tool cap** at 200 names (`src/farmbench/providers/prompt.ts:225-226`; Wave C).
- **Harvest yield** from `yieldPotentialPerAcre × cumulativeQuality` and capped nutrient export (`src/farmbench/engine/crop-completion.ts`, `lat.md/crops.md#Yield and harvest`).
- **Grain sale dry+haul** in the scripted driver (`src/farmbench/runner/scripted.ts`; F2).
- **Persona non-domination** includes information-gathering actions (`src/farmbench/runner/personas.ts#DOMINATION_OBJECTIVES`; seventh pass).

## Validation note

`lat.md/` was not modified by this audit (all deliverables are confined to `agent-readiness-v2/precision-agronomy-farmer/`), so there is no knowledge-graph change to validate. `lat check` was invoked as a read-only validation but returned "Check failed" with no diagnostics; the `lat` CLI is not installed in this workspace (consistent with `agent-readiness/implementation-status.md:190`). Any graph issue is therefore pre-existing and outside this audit's scope. Code line numbers above were verified against the current files during this session.
