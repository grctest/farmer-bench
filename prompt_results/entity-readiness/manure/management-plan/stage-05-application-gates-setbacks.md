# Stage 5 — Application gates and setbacks — MMP compliance

Verdict: **Partially functional**. Entity: `manure management plan`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `apply_manure` (`tools/registry/manure.ts`) and `manage_manure action:apply`; both consume engine-derived nutrients, not caller values. | source-verified |
| Gates | `manureSetbackCheck` (`manure-application.ts:630-687`) uses `MANURE_SETBACK_M` water 30 m / well 30 m / house 90 m (`:560-564`) and the calibrated `MANURE_SETBACK_FT` 200/50/800 ft table (`:573-579`); breach stays committable but multiplies efficacy by 0.5 and records `manure_runoff`. | source-verified |
| Winter | `manureWinterSpreadAssessment` plus `manureVarianceActive(state, yearIndex)` decide the frozen-ground ban; current `applyFinishedCompost` uses the calibrated assessment (`manure-storage.ts:853-873`) — prior M-08 is fixed. | source-verified |
| Effective | Nutrients are recomputed from state species and field acres (`calculateManureNutrients`), scaled by efficacy and written with `applyNutrients` (`manure-storage.ts:874-906`). | source-verified |
| Caller forgery | No `nitrogenKgHa`/`phosphorusKgHa`/`potassiumKgHa` caller argument is consumed; registry scales state soil values only (`tools/registry/manure.ts:185-195`). | source-verified |
| Invariant | Field nutrient state survives `assertStateInvariants`; implementation of the work order is synchronous, not queued. | source-verified |

## Findings touching this stage

- **M-06 (Low, open)** — Prompt identity premise is stale: facility, species and duty tables are distinct. Fix: In audit prompts and facing docs, name `MANURE_STORAGE_KINDS` as the sole pricing/capacity authority for manure management plan, with `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` identified as separate species and duty tables.

## Source anchors

- `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (manure management plan: 18,000 (largest storage kind)c fine, per parent facility kindc/kg capacity)
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` / `#haulManure` / `#applyFinishedCompost`
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
- `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.
