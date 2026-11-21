# Findings and fixes — precision-agronomy farmer (v3)

Severity-ranked re-analysis of every v1/v2 finding plus new ones. Every status was re-derived from **current** source and fresh fixed-seed (`1`) dispatcher probes this session; v1/v2 line numbers were not trusted. Probes: `/tmp/opencode/probe-pa-v3-stages.ts`, `probe-pa-v3-profit.ts`, `probe-pa-v3-info.ts`, `probe-pa-v3-noise.ts`, `probe-pa-v3-zone.ts`, run with `/workspace/.tools/bun` from `/workspace/farmer-bench`. Fix locations use current symbols/lines.

## Severity summary and status

| ID | Severity | Status | Finding |
|---|---|---|---|
| PA-2 | Critical | FIXED | `variable_rate_apply` now usable under `standard` |
| PA-1 | Critical | FIXED | `get_advice` hidden-truth leak (error-magnitude residual) |
| PA-4 | High | STILL OPEN | `get_management_zones` reads only realism `field.zones` |
| PA-5 | High | STILL OPEN | Per-zone VRI settlement helpers uncalled; whole-field mean used |
| PA-7 | High | STILL OPEN | No positive information ROI on seed 1 |
| PA-6 | High | FIXED | Scout-only wildlife damage; alerts now actionable |
| PA-8 | High | FIXED | `scout_field` returned free un-noised truth |
| PA-9 | High | STILL OPEN | Pest thresholds/resistance advisory-only; spray ungated |
| PA-3 | Medium | PARTIALLY FIXED | Imagery zone precondition engine-side; payload dropped by tool |
| PA-10 | Medium | STILL OPEN | Label checks mostly non-blocking |
| PA-11 | Medium | FIXED | Schemas collapse to `['action']` |
| PA-12 | Medium | PARTIALLY FIXED | Information alerts late/nameless; generic alerts improved |
| PA-13 | Medium | STILL OPEN | Strip-trial estimate out of horizon; night settlement dead |
| PA-14 | Medium | FIXED | Nitrate credit never changed soil (now applied) |
| PA-15 | Medium | PARTIALLY FIXED | Variable-rate commit helpers partly uncalled |
| PA-16 | Medium | STILL OPEN | `schedule_fertigation` partial commit; not zoned |
| PA-17 | Medium | PARTIALLY FIXED | Sensor fidelity works; bias/conflict dead; `error` leaked |
| PA-18 | Medium | STILL OPEN | Mail routing notice-only |
| PA-19 | Medium | STILL OPEN | `get_climate` empty under `standard` |
| PA-20 | Medium | STILL OPEN | Moisture scouting ignores climate |
| NEW-1 | Medium | FIXED | NAV had no sensor/automation capital bucket |
| NEW-2 | Medium | FIXED | `get_zone_detail` unusable for management zones |
| NEW-3 | Medium | NEW | Imagery tool drops enabling-tool payload |
| NEW-5 | Medium | NEW | Zone-scoped `soil_test` rejects management zones |
| NEW-4 | Low | NEW | No standalone zone/prescription authoring tool |
| NEW-6 | Low | NEW | Opportunities never rotate to information domains |

---

## Critical

### PA-2 — `variable_rate_apply` unusable under `standard` (FIXED)

**v1:** Critical open. **v2:** Critical, STILL OPEN. **v3:** FIXED, probe-confirmed.

**Evidence:** `fieldZoneIds` merges `field.zones` and `field.managementZones` (`src/farmbench/tools/registry/observability.ts:70-75`), and `variable_rate_apply` validates through it (`:537,548`) and persists approved plans with deterministic ids + audit log (`:609-731`). Precision-grid `soil_test` writes `Z-01`-style management zones (`src/farmbench/tools/registry/field-work.ts:1305-1353`, `src/farmbench/engine/soil-variable-rate.ts#managementZonesToLegacy`). Probe: `variable_rate_apply` on Z-01..Z-03 → all `OK`; earlier v2 probe returned `ZONE_NOT_FOUND`.

**Residual:** the argument schema is still generated rather than a hand-written typed `zoneRates[]` (tied to NEW-4). No fix required for the blocker.

### PA-1 — Hidden-truth leak in `get_advice` (FIXED)

**v1/v2:** Critical open → FIXED since v1. **v3:** FIXED; residual noted.

**Evidence:** `const { truth: _hiddenTruth, ...publishedObservation } = observation` (`src/farmbench/tools/registry/info-advice.ts:185-186`). Probe `ADVICE_OBS_KEYS` has no `truth`. `lat.md/information-programs.md#Advice and rumours` documents the omission.

**Residual fix:** round/omit `observation.error` at `info-advice.ts:185-186`; add a full-observability envelope regression failing on `truth`/raw `error`.

## High

### PA-4 — `get_management_zones` reads the wrong seam (STILL OPEN)

**v1/v2:** High open. **v3:** STILL OPEN, probe-confirmed.

**Evidence:** after a precision-grid soil test the field had `managementZones=[Z-01,Z-02,Z-03]` and 6 prescriptions, but `get_management_zones` returned `zoneCount:0, zones:[]`. Tool delegates to `describeFieldZones` (`src/farmbench/tools/registry/advanced-systems.ts:1499,1565`), which reads `field.zones ?? []` (`src/farmbench/engine/field-zones.ts:450-469`). The correct reader `describeManagementZoneSeam` (`src/farmbench/engine/crop-zones.ts:1003-1059`) is wired only to `get_field_status` (`observability.ts:129`).

**Fix:** call `describeManagementZoneSeam(state, fieldId)` from `managementZonesTool`, or merge `managementZones` into `describeFieldZones`; regression assert `zoneCount===3` after `soil_test` under `standard`.

### PA-5 — Per-zone VRI averaged / settlement unwired (STILL OPEN)

**v1/v2:** High open. **v3:** STILL OPEN (new helper code exists but is dead).

**Evidence:** `settleVariableIrrigation`/`withIrrigationSettlement` (`src/farmbench/engine/variable-irrigation.ts:92-127`) and the `vriSettlement` reader (`src/farmbench/engine/crop-zones.ts:972-979`) have **no writers called from any tool or night tick**. Irrigation still computes one `effectiveMm = appliedMm × stageWeight × uniformity × setback × variableIrrigationFactor(field)` (`src/farmbench/engine/water-rights.ts:835-840`), where `variableIrrigationFactor` is an acreage-weighted clamped mean (`variable-irrigation.ts:71-85`). Probe after irrigation: `vriSettlement = null`, only whole-field soil water changed.

**Fix:** call `settleVariableIrrigation` + `withIrrigationSettlement` in `applyIrrigateCompletion` (`water-rights.ts:835-889`) and apply each zone's `effectiveMm` in `crop-zones.ts`; or rename the helper and correct `lat.md/crops.md#Precision imagery and decision support` and `lat.md/land-water.md:57`.

### PA-7 — No positive information ROI on seed 1 (STILL OPEN)

**v1/v2:** High open. **v3:** STILL OPEN, re-measured.

**Evidence:** fresh four-way seed-1 probe: full info profit −6,025,348¢ / NAV 20,560,652¢ / 734 bu; baseline −5,450,338¢ / 21,135,662¢ / 891 bu; `deltaProfit = deltaNav = −575,010¢`. Removing wildlife (−5,814,848¢) or irrigation (−6,008,028¢) did not change 734 bu. `README.md:3-7` and `lat.md/validity-evidence.md#Baselines` document uncalibrated economics; no profitability floor exists.

**Fix:** land PA-5/13/15/16 wiring and calibrate damage so paid interventions suppress real loss; add a multi-seed validity regression failing closed when information never improves profit. Profitability floors/fixed-cost calibration stay an external economics task.

### PA-6 — Scout-only wildlife damage and stale/nameless alerts (FIXED)

**v1/v2:** High open. **v3:** FIXED, probe-confirmed.

**Evidence:** `wildlifeFieldFactor` returns 1 when `controls.length === 0` (`src/farmbench/engine/wildlife.ts:234-246`); `freshWildlifeObservation` age-filters (`:279-295`); `wildlifeAlerts` uses the fresh observation and names `install_wildlife_control`/`scout_wildlife` in the message (`:441-474`). Probe: scouting + control install OK, status shows efficacy 0.78.

**Residual fix:** emit a `crop_damage` complaint from high observed pressure (still declared but not produced in `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS`).

### PA-8 — `scout_field` gave free hidden truth (FIXED)

**v1/v2:** High open → FIXED since v1. **v3:** FIXED; extended.

**Evidence:** `scout_field` publishes seeded ±12% noisy pest/quality values (`src/farmbench/tools/registry/field-work.ts:530-570`) and now folds `scoutingSensorMultiplier`/`scoutingSubscriptionMultiplier` into that noise (`:532-548`), so paid information tightens the free read. Bare ground returns `NO_CROP`.

### PA-9 — Pest thresholds/resistance advisory-only / dead (STILL OPEN)

**v1/v2:** High open. **v3:** STILL OPEN.

**Evidence:** `pestTreatmentDecision` is called only at `src/farmbench/tools/registry/field-work.ts:1427` (scout advice), never in spray booking. `economicThresholdPressure`/`projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:387,552`) remain caller-free. `fieldPestQuality` uses a pressure proxy, not stored resistance.

**Fix:** gate spray booking on a fresh above-threshold scout decision; feed `resistanceByMoa` into `fieldPestQuality`; wire the trajectory into rollover, else correct `lat.md/precision-agronomy.md#Pest pressure`.

## Medium

### PA-3 — Imagery zone precondition undiscoverable at failure (PARTIALLY FIXED)

**v1:** Critical open. **v2:** High partially fixed. **v3:** Medium, PARTIALLY FIXED.

**Evidence:** engine now returns a distinct `NO_MANAGEMENT_ZONES` with `data.enablingTool='soil_test'`, `args:{samplingMode:'precision_grid'}` (`src/farmbench/engine/imagery.ts:235-249`) and reads `managementZones` first. But `src/farmbench/tools/registry/imagery.ts:60-63` returns `data:{orderId}` on failure, discarding the payload; probe saw only the bare code. Once zones exist, apply is OK (45,000¢).

**Fix:** propagate `result.data` in the registry handler; keep the distinct code.

### PA-10 — Label checks mostly non-blocking (STILL OPEN)

**Evidence:** comment "recorded, never blocking" remains at `src/farmbench/tools/registry-work-orders.ts:1080`; `BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts:226-231`) uses caller-supplied context. Fix: derive context from state or document the BOOK/BLOCK split with an actionable notice.

### PA-11 — Schemas collapse to `['action']` (FIXED)

**Evidence:** `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:24,148-152`); `listTools()` shows 401 tools and every stage tool is exposed; probes reached handlers with real args. Residual: `variable_rate_apply` still uses a generated schema (see NEW-4).

### PA-12 — Alerts late and not actionable (PARTIALLY FIXED)

**Evidence:** `AlertObservation` now has `enablingTool?` (`src/farmbench/engine/observe.ts:292-315`) and `noticeEnablingTool` populates it for notices (`:981-990`); seed-1 probe showed a herd alert naming `get_herd_status`. Still open: imagery/consultation/letters generators emit bare text, and imagery alerts fire only after expiry (`imagery.ts:295-314`). Fix: add `enablingTool` to those generators and pre-expiry imagery notices.

### PA-13 — Strip trials report-only / out of horizon (STILL OPEN)

**Evidence:** `settleStripTrialsNight` (`src/farmbench/engine/strip-trials.ts:260-302`) has **no callers**; `stripTrialEstimate` is used only by read tools (`info-economy.ts:877,912`, `info-value.ts:105`). Probe: `annualMeanDifference:null`, `completedYears:0` at creation and after a full season. Fix: call night settlement at year rollover, expose settled values, and let planting/variety consume them.

### PA-14 — Nitrate credit advisory-only (FIXED)

**Evidence:** `src/farmbench/tools/registry/field-work.ts:785-815` computes `soilTestNitrateCredit` and applies `creditedKgHa` through `applyNutrientFlux`, replay-guarded by test id. Probe: soil nitrate 35 → 71.07 kg/ha, `appliedNitrateCreditKgHa:36.07`.

### PA-15 — Variable-rate commit functions uncalled (PARTIALLY FIXED)

**Evidence:** `persistVariableRateToField` is now called from `precisionGridPrescription` (`field-work.ts:1327-1336`), writing management zones + prescriptions under `standard`. Still uncalled by tools: `applyVariableRateToField` (only through `persistVariableRateToField`), `limeRecommendationTonsPerAcre` (`soil-variable-rate.ts:153`), `prescriptionRatesByZone`/`fieldPrescriptionRatesByZone` (`:332,347`). Fix: use lime recommendation as `apply_lime` default and have `fertilise_field` read per-zone prescription rates.

### PA-16 — `schedule_fertigation` partial commit / not variable-rate (STILL OPEN)

**Evidence:** handler books irrigation then fertilizer sequentially and returns the failure state with the irrigation order possibly surviving (`src/farmbench/tools/registry/crop-animal-expansion.ts:286-313`). `planFertigationZoneRates` (`soil-variable-rate.ts:615-656`) has no callers; probe with un-inventoried product → `INSUFFICIENT_INVENTORY`. Fix: validate both before persisting, commit in one transition, accept `zoneRates[]`.

### PA-17 — Advice-quality helpers dead; sensors ignored by scouting (PARTIALLY FIXED)

**Evidence:** fixed — sensor/subscription fidelity folds into `get_advice` (`info-advice.ts:151-165`; probe 1/59.4 → 0.455/0.83) and into `scout_field` (`field-work.ts:530-548`). Still open — `adviceQualityMultiplier` calls `adviceBiasScore`/`adviceConflictDiscount` (`info-network.ts:337-348`) but has no callers; `observation.error` magnitude still published. Fix: multiply the quality multiplier into fidelity; omit/round `error`.

### PA-18 — Mail routing notice-only (STILL OPEN)

**Evidence:** `routeLetter` gained an optional dispatch hook and `letterDispatchRequest` (`src/farmbench/engine/letters.ts:244-304`), but the tool calls it without a dispatcher (`src/farmbench/tools/registry/letters.ts:104-119`), so no tool is invoked. Fix: inject a dispatcher callback or reword `lat.md/information-programs.md#Physical letters and light triage`.

### PA-19 — `get_climate` empty under `standard` (STILL OPEN)

**Evidence:** probe `{regime:null, history:[], definition:null}`; no activation tool in `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`get_climate` at `:1624`). Fix: report the neutral case explicitly or add a gated `set_climate_regime`.

### PA-20 — Moisture scouting ignores climate (STILL OPEN)

**Evidence:** `scoutingTruth`/`scoutingObservation`/`createScoutingRecord` accept `climate` (`src/farmbench/engine/scouting.ts:57,175,238`), but the caller at `src/farmbench/tools/registry/info-economy.ts:591-598` passes none. Fix: thread `state.climate` through.

### NEW-1 — NAV has no sensor/automation capital bucket (FIXED)

**v2:** Medium open. **v3:** FIXED. `NavBreakdown` now has `automationAssets?` and `sensors?` (`src/farmbench/engine/scoring.ts:32-48`), `sensorCapitalCents` at `:140`, included in totals at `:247-264` and liquidation at `:766-767`. Information hardware no longer scores as pure loss.

### NEW-2 — `get_zone_detail` unusable for management zones (FIXED)

**v2:** Medium open. **v3:** FIXED. `getZoneDetail` reads `field.zones ?? field.managementZones` (`src/farmbench/tools/registry/observability.ts:248-259`); probe `get_zone_detail Z-01` → OK with prescriptions.

## NEW findings (first recorded in v3)

### NEW-3 — Imagery tool drops the enabling-tool payload (Medium, NEW)

**Description:** The engine's `NO_MANAGEMENT_ZONES` result carries `enablingTool:'soil_test'` and `args:{samplingMode:'precision_grid'}` (`src/farmbench/engine/imagery.ts:239-249`), but `src/farmbench/tools/registry/imagery.ts:60-63` replaces failure data with `{orderId}`. Probe confirmed the agent sees only the code. Fix: spread `result.data` into the tool result on failure and add a regression asserting the payload reaches the agent.

### NEW-4 — No standalone management-zone / prescription tool (Low, NEW)

**Description:** `listTools()` (401 tools) contains neither `build_management_zones` nor `variable_rate_prescription`. The engine functions `buildManagementZones`/`variableRatePrescription` (`src/farmbench/engine/soil-variable-rate.ts:74,180`) are reachable only via `soil_test {samplingMode:'precision_grid'}`. An agent cannot author a custom zone map or re-run a prescription without re-paying for a lab test. Fix: add read/write tools with a typed `zones[]`/`samples[]` schema, or document soil test as the single authoring path.

### NEW-5 — Zone-scoped `soil_test` rejects management zones under `standard` (Medium, NEW)

**Description:** After a precision-grid test created Z-01..Z-03, `soil_test {zoneId:'Z-01'}` returned `ZONE_NOT_FOUND`. Validation uses `(field.zones ?? [])` at `src/farmbench/tools/registry/field-work.ts:700-713`. Fix: validate against `field.zones ?? field.managementZones`, mirroring `fieldZoneIds` in `observability.ts:70-75`.

### NEW-6 — Opportunities never rotate to information domains (Low, NEW)

**Description:** Seed-1 `get_observation` opportunities stayed `poultry`, `crop`, `livestock_processing`, `herd` (`src/farmbench/engine/observe.ts:841` four-item slice) even while information domains were active; no `soil_test`/`scout_field`/`order_imagery`/`get_advice` opportunity appears. Fix: add information-domain opportunity entries with satisfied `requires` and rotate the slice by active domains.

---

## Cross-cutting fixes already landed (verified, not re-litigated)

- Hidden truth stripped from advice and scout reads (PA-1/PA-8).
- Merged zone-seam reads in `get_field_status`/`get_zone_detail`/`variable_rate_apply` (PA-2/NEW-2).
- Nitrate credit applied to soil N with idempotency (PA-14).
- Sensor/subscription fidelity in advice and scouting (PA-17).
- NAV sensor/automation buckets (NEW-1).
- Wildlife scout-only damage removed and alerts name tools (PA-6).
- Fallback schemas expose real arguments; all stage tools exposed (PA-11).
- Alert `enablingTool` field and notice-derived enabling tools (PA-12).

## Items requiring external data or a product decision

- Profitability floor and fixed-cost/yield calibration (PA-7); the reference season still loses on every seed.
- Perennial years-to-bearing versus 365-day horizon, and fish price/catalog data (out of this persona's scope, noted in `lat.md/agent-readiness.md#Final remediation pass`).

## Validation note

No source, `lat.md/`, or other folder was modified by this audit; all deliverables are confined to `agent-readiness-v3/precision-agronomy-farmer/`. No knowledge-graph content was added or changed, so there is no graph change to validate. `lat check` was invoked as a read-only validation and returned a bare "Check failed" with no diagnostics; the `lat` CLI is not installed in this workspace (consistent with the v1/v2 audit notes). Any graph issue is therefore pre-existing and outside this audit's scope. All cited line numbers and symbols were verified against current source during this session.
