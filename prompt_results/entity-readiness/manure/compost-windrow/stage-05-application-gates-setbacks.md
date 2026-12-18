# Stage 5 — Application gates and setbacks

**Verdict: Source-functional.** The calibrated setback and winter gates, plus the state-only DNR variance, gate a real spread and change the field's N/P/K and amendment record; breaches cut efficacy and record a violation rather than being silently ignored. All evidence `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Base setbacks water 30 m, well 30 m, house 90 m | `manure-application.ts#MANURE_SETBACK_M` `:560-564` | source-verified |
| Calibrated 200/50/800 ft classes | `manure-application.ts#MANURE_SETBACK_FT` `:573-579`, `#manureSetbackMetres` `:603-629` | source-verified |
| Winter split + CFO >500 AU + state variance only | `manure-application.ts#MANURE_WINTER_RULES` `:140+`, `#manureWinterSpreadAssessment` `:204-280`, `#manureVarianceActive` `:182-192` | source-verified |
| Compost path calls both gates with field/weather-derived inputs | `manure-storage.ts#applyFinishedCompost` `:1013-1097` | source-verified |
| Unknown distances treated as breach; violation recorded | `manure-storage.ts#applyFinishedCompost` `:1052-1071` | source-verified |
| Field soil N/P/K and amendment record actually mutate | `manure-storage.ts#applyFinishedCompost` `:1098-1130`; `soil-amendments.ts#applySoilAmendment` `:355-368` | source-verified |

## Complete trace

- **Public tool/action + exact schema:** `manage_manure action:apply(windrowId, fieldId)` (`tools/registry/manure-storage.ts:36-176`). No caller-supplied setback/winter/nutrient override is accepted by the compost handler, so forged values cannot reach the gate.
- **Registration and availability predicate:** as stage 1; the field id is validated against `state.fields`.
- **Handler:** `case 'apply'` calls `applyFinishedCompost(state, windrowId, fieldId, state.clock, context.seed)` (`tools/registry/manure-storage.ts:344-365`).
- **Engine mutation:**
  - `applySoilAmendment` first enforces the stage window (`AMENDMENT_OUT_OF_WINDOW_STAGES = flowering/grain_fill/mature`), verifies a catalog price, cap and cash, writes a dated `PersistentAmendmentRecord` with `durationDays: 365`, and posts the `fertilizer`/`cash` entry (`soil-amendments.ts:236-368`). A repeat on the same clock stamp is a no-op.
  - `manureSetbackCheck` is fed the field's `distanceToWaterM/WellM/HouseM`, `waterClass`, `incorporatedWithin24hSameDate`, `permanentVegetatedBufferFt`; a breach multiplies efficacy by 0.5 and records `manure_runoff`. Unknown distances force a 0.5 cut and a violation (`:1052-1071`).
  - `manureVarianceActive(state, yearIndex)` only matches a persisted `emergency_dnr_variance` stamped for the crop year — a caller boolean cannot lift the ban (`:1072`, `manure-application.ts:182-192`).
  - Field-local `weatherForField(...)` supplies snow/frozen inputs to `manureWinterSpreadAssessment` using the feedstock profile's `nutrientBasis` and `manureStorageAnimalUnits(state)`; when the calibrated rule is inapplicable it falls back to the conservative calendar ban. A prohibited application cuts efficacy by 0.5 and records `manure_window` unless a variance is active (`:1073-1097`).
  - Nutrients are computed from `windrow.finishedKg` via `calculateManureNutrients` (`immediate_incorporation`) and scaled by the accumulated `efficacyFactor`; `applyNutrients` writes N/P/K to the target field (`:1098-1130`). `recordViolation` feeds the Night inspection lottery.
- **Scheduler/Night caller:** gates are synchronous in the tool call; recorded violations are sampled/settled by the Night compliance/waste sweep (`finance/compliance-night.ts#inspectionLotteryNight`, `finance-system.ts:175`).
- **Persisted state and invariants:** `field.amendments`, `field.soil`, `compliance.violations`, ledger entries; amendment expiry persists across the year boundary via `untilYearIndex` (`soil-amendments.ts:305-318`). Invariants validate amendment records (`state/invariants-extra.ts`) and manure storage mass.
- **Observation/alert:** `apply_manure` publishes `applicationRules` as a display-only projection of the same authorities (docs `lat.md/environmental-systems.md:25`); `observation` exposes field soil and application records. The compost handler returns `efficacyFactor`, `finishedKg`, `lostKg` and scaled `nutrients` to the agent (`manure-storage.ts:1144-1151`).
- **Ledger/NAV settlement:** the amendment charge is the only cash move on application (`soil-amendments.ts:319-354`); efficacy cuts reduce nutrient value, not cash. Violations can later produce an inspection fine (Night).
- **Exact source symbol:** `manure-storage.ts#applyFinishedCompost`; `manure-application.ts#manureSetbackCheck`, `#manureWinterSpreadAssessment`, `#manureVarianceActive`, `#MANURE_SETBACK_M`; `soil-amendments.ts#applySoilAmendment`.
- **Findings:** CW-02 (Med — unsupported feedstock prevents reaching this stage), CW-06 (Low — charge semantics), no gate defect found.
