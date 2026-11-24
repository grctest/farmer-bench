# Findings and fixes — precision-agronomy farmer (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, and `FIXED`-with-residual finding was re-opened against current source. One light seed-1 probe (`/tmp/opencode/v4-light-probe.ts`) checked tool registration and three read tools; full-season probes were not re-run. **All other findings are source-verified, runtime not re-probed** and no probe result is fabricated. v3 IDs are retained; **status is v4 status**.

Severity: **Critical** = hidden-state leak or core action unusable; **High** = blocks/misleads a profitable information strategy; **Medium** = survivable wiring/observability gap; **Low** = polish. Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** first raised/re-broken in v4 (none here).

---

## PA-10 — Medium — PARTIAL — Legal-mirror label cuts now block; non-legal cuts BOOK-only

**Evidence.** `BLOCKING_LABEL_REASONS` now covers state-derived legal-mirror cuts `PHI`/`REI`/`PLANT_BACK`/`BUFFER` (`src/farmbench/tools/work-order-label-checks.ts:226-231`), with a `ZoneSprayBlock` path that refuses an order instead of booking it; expired stock is an explicit violation (`src/farmbench/tools/registry-work-orders.ts:519`). Remaining by design: non-legal cuts are "recorded, never blocking" (`:1122`) per the documented Clarkson-law constraint. Source-verified, runtime not re-probed.

**Remaining fix.** Emit an actionable notice with `enablingTool` for BOOK-only violations, or document the BOOK/BLOCK split in `lat.md/precision-agronomy.md`. No state-derived blocking gap remains for legal cuts.

## PA-9 — High — FIXED — Spray booking gated by threshold, consult and resistance

**Evidence.** `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work.ts:79-150`) now refuses sprays when the freshest scout is below the action threshold (`BELOW_ACTION_THRESHOLD`, `enablingTool:scout_field`), when a paid crop consult advises verification (`enablingTool:manage_consultation`), or when same-mode resistance reaches `SPRAY_RESISTANCE_GATE = 0.9` (`RESISTANCE_LIMIT`); it is called in the spray-booking handler at `:201`. Source-verified, runtime not re-probed.

**Residual (Low).** `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:571`) still has no callers; use the booked `sprayApplications` counter or relabel the helper advisory. The spray gate itself is closed.

## PA-16 — Medium — still-open — `schedule_fertigation` still not variable-rate / partial commit

**Evidence.** `planFertigationZoneRates` (`src/farmbench/engine/soil-variable-rate.ts:681`) has no callers (source-wide grep). The `schedule_fertigation` handler in `src/farmbench/tools/registry/crop-animal-expansion.ts` still books irrigation then fertilizer sequentially. Source-verified, runtime not re-probed.

**Exact fix.** Validate both inventory draws before persisting, commit in one transition, and accept `zoneRates[]` via `planFertigationZoneRates`.

## PA-15 — Medium — still-open (residual) — Variable-rate commit helpers partly uncalled

**Evidence.** `prescriptionRatesByZone` is now consumed by advisory code (`src/farmbench/tools/registry/field-work-advisory.ts:74,78`) and `applyVariableRateToField` is used internally by `persistVariableRateToField` (`src/farmbench/engine/soil-variable-rate.ts:627,665`), but `limeRecommendationTonsPerAcre` (`:153`) is still not wired as an `apply_lime` default and per-zone rates do not reach `fertilise_field`. Source-verified, runtime not re-probed.

**Exact fix.** Use `limeRecommendationTonsPerAcre` as the `apply_lime` default and have `fertilise_field` read `fieldPrescriptionRatesByZone`.

## PA-20 — Medium — still-open — Scouting ignores state climate

**Evidence.** `createScoutingRecord` accepts `climate` (`src/farmbench/engine/scouting.ts:52,181`) and threads it into `scoutingTruth`, but the only tool caller at `src/farmbench/tools/registry/info-economy.ts:592-600` omits it. Source-verified, runtime not re-probed.

**Exact fix.** Add `climate: state.climate` to the `createScoutingRecord` call at `info-economy.ts:592`.

## PA-19 — Medium — still-open — `get_climate` empty under `standard`

**Evidence.** Light probe: `get_climate` returned `{regime:null, history:[], definition:null}` on seed 1. The tool is registered (`src/farmbench/tools/registry/advanced-systems.ts#climateTool:1678-1704`) and its description explicitly documents the neutral case, but no `set_climate_regime` activation tool exists (source-wide grep). Probe-confirmed.

**Exact fix.** Report a neutral regime object with explicit `enabled:false` and the enabling condition, or add a gated `set_climate_regime` tool.

## NEW-5 — Medium — still-open — Zone-scoped `soil_test` rejects management zones

**Evidence.** `soil_test` validates `zoneId` against `(field.zones ?? [])` only (`src/farmbench/tools/registry/field-work.ts:735-742`); a precision-grid test creates Z-01-style entries in `field.managementZones`, which this check ignores. `get_zone_detail` already merges both seams (`observability.ts:323`). Source-verified, runtime not re-probed.

**Exact fix.** Validate against `field.zones ?? field.managementZones`, mirroring `fieldZoneIds` in `src/farmbench/tools/registry/observability-variable-rate.ts:12-13`.

## PA-3 / NEW-3 — Medium — still-open — Imagery registry discards enabling payload

**Evidence.** Engine `NO_MANAGEMENT_ZONES` carries `enablingTool` and `args`, but `src/farmbench/tools/registry/imagery.ts:47-49` (order) and `:65-67` (apply) replace failure data with `{fieldId, productId}` / `{orderId}`. Source-verified, runtime not re-probed.

**Exact fix.** Spread `result.data` into the tool result on failure and add a regression that the payload reaches the agent.

## PA-12 — Medium — PARTIAL — Imagery/mail alerts fixed; consultation still nameless

**Evidence.** FIXED: imagery alerts now fire in the days *before* expiry and name `order_imagery` (`src/farmbench/engine/imagery.ts:340-370`); letter alerts name `manage_mail` and use letter expiry (`src/farmbench/engine/letters.ts:385-405`). Remaining: `consultationAlerts` (`src/farmbench/engine/consultation.ts:348-368`) still returns bare text with no `enablingTool`. Source-verified, runtime not re-probed.

**Remaining fix.** Add `enablingTool` to `consultationAlerts` only.

## NEW-4 — Low — still-open — No standalone zone/prescription authoring tool

**Evidence.** Light probe: `build_management_zones` and `variable_rate_prescription` are absent from `listTools()`. `buildManagementZones`/`variableRatePrescription` remain reachable only via `soil_test {samplingMode:'precision_grid'}`. Probe-confirmed.

**Exact fix.** Add read/write tools with typed `zones[]`/`samples[]` schemas, or document soil test as the single authoring path in `lat.md/precision-agronomy.md`.

## NEW-6 — Low — PARTIAL — Information-domain opportunity rotation

**Evidence.** A `soil_test` profit lever now exists (`src/farmbench/engine/profit-opportunities.ts:96,624`), the observation slice widened from four to eight (`src/farmbench/engine/observe.ts:10`), and one persona-critical slot is reserved (`:13-29`), but there is no full rotation to newly active information domains. Source-verified, runtime not re-probed.

**Exact fix.** Add information-domain opportunities with satisfied `requires` and rotate the slice by active domains.

---

## PA-7 — High — PARTIAL — Published flags verified; seed 1 still unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit. **Caveat:** this is the whole-farm scripted driver; seed 1 remains unprofitable, no information-specific band exists, and a persona-pure information ROI was not re-probed.

**Exact fix.** None at benchmark level. If persona-pure ROI matters, publish a dedicated information-spend reference band and re-probe.

## PA-5 — High — FIXED — Per-zone VRI settlement wired

**Current evidence.** `src/farmbench/engine/water-rights.ts:18-20` imports `settleVariableIrrigation`, `variableIrrigationFactor`, `withIrrigationSettlement`; calls at `:1000` and `:1074`; `vriSettlement` is read at `src/farmbench/engine/crop-zones.ts:1031`. Source-verified, runtime not re-probed.

## PA-4 — High — FIXED — `get_management_zones` reads the correct seam

**Current evidence.** `src/farmbench/tools/registry/advanced-systems.ts:11` imports `describeManagementZoneSeam` and `managementZonesTool` calls it at `:1629`, returning `source:'managementZones'`. Light probe: `get_management_zones` → `OK`, `source:'managementZones'` (zoneCount 0 on unmodified opening state, as expected).

## PA-13 — Medium — FIXED — Strip-trial night settlement wired

**Current evidence.** `src/farmbench/engine/finance-system.ts:55` imports and `:142` calls `settleStripTrialsNight` (`src/farmbench/engine/strip-trials.ts:260`). Source-verified, runtime not re-probed.

## PA-17 — Medium — FIXED — Advice-quality multiplier live

**Current evidence.** `src/farmbench/tools/registry/info-advice.ts:8,182` imports and multiplies `adviceQualityMultiplier`, which calls `adviceBiasScore` (`src/farmbench/engine/info-network.ts:350-352`). The earlier `error` leak is closed: `adviceObservation` publishes a deliberately coarse `errorBand` derived from published parameters, never the realized error (`src/farmbench/engine/info-network.ts:297-323`).

## PA-18 — Medium — FIXED — Mail routing invokes a dispatcher

**Current evidence.** `src/farmbench/tools/registry/letters.ts:26` builds the dispatcher `routeLetter` needs and `:141` calls it with that dispatcher; `letterDispatchRequest` lives at `src/farmbench/engine/letters.ts:302,332`. Source-verified, runtime not re-probed.

## Other preserved FIXED paths

PA-1 (`adviceObservation` publishes a sanitized envelope with no `truth` and only a coarse `errorBand`, `src/farmbench/engine/info-network.ts:297-323`, called at `src/farmbench/tools/registry/info-advice.ts:204`); PA-2 (`fieldZoneIds` merges seams, `observability.ts:70-75`); PA-6 (wildlife scout-only damage removed, `src/farmbench/engine/wildlife.ts:291-350`; threshold/payback decision at `:244-283`); PA-8 (noisy scout reads, `field-work.ts:530-570`); PA-11 (`fallbackArgKeysFor` merges common keys, `src/farmbench/tools/input-schema-fallbacks.ts:24,148`); PA-14 (nitrate credit via `applyNutrientFlux`, `field-work.ts:785-815`); NEW-1 (`NavBreakdown.sensors/automationAssets`); NEW-2 (`getZoneDetail` merges seams, `observability.ts:323`).

---

## v3 findings now closed by applied fixes

- **PA-4** — management-zone-aware `get_management_zones` (post-v3 VRI/zone wiring).
- **PA-5** — per-zone VRI settlement now called from irrigation completion.
- **PA-9** — spray booking gated by fresh scout threshold, crop consult and resistance (`field-work.ts#sprayThresholdBlock:79-150,201`).
- **PA-1 / PA-17 residual** — `adviceObservation` publishes a coarse `errorBand`, not raw `error` or `truth` (`info-network.ts:297-323`).
- **PA-10** (legal half) — `PHI`/`REI`/`PLANT_BACK`/`BUFFER` now block from state (`work-order-label-checks.ts:226-231`); BOOK-only cuts remain by design.
- **PA-12** (imagery/mail half) — pre-expiry imagery alerts and `manage_mail` enabling tool (`imagery.ts:340-370`, `letters.ts:385-405`); consultation alerts remain nameless.
- **PA-7** — PARTIAL: published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no information-specific ROI band.
- **PA-13** — strip-trial night settlement wired.
- **PA-17** — advice-quality multiplier now live.
- **PA-18** — routed letters invoke tools.
- **NEW-6** — partially closed by a `soil_test` lever and an 8-slot observation slice.

## Recommended fix order

1. PA-9 is now closed (spray gating); keep its regression. PA-10 residual: BOOK-only violation notices.
2. NEW-5/PA-3/NEW-3/PA-16/PA-15 (zone-scoped tool and wiring/discoverability).
3. PA-19/PA-20/PA-12/NEW-4/NEW-6 remainder (advisory/observability polish).
4. Preserve all FIXED paths and their regression tests; keep hidden truth out of advice/scout reads.
