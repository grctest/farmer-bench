# Stage 5 — Application gates and setbacks — MMP compliance

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `apply_manure` (`tools/registry/manure.ts`) and `manage_manure action:apply`; both consume engine-derived nutrients, not caller values. | source-verified |
| Gates | `manureSetbackCheck` uses `MANURE_SETBACK_M` water 30 m / well 30 m / house 90 m (`manure-application.ts:560-564`) and the `MANURE_SETBACK_FT` 200/50/800 ft table (`:574-576`); breach is committable but multiplies efficacy and records `manure_runoff`. | source-verified |
| Winter | `manureWinterSpreadAssessment` plus `manureVarianceActive(state, yearIndex)` decide the frozen-ground ban; `applyFinishedCompost` runs the calibrated assessment (`manure-storage.ts:947-963`). | source-verified |
| Effective | Nutrients recomputed from state species/acres via `calculateManureNutrients`, scaled by efficacy and written with `applyNutrients` (`:965-997`). | source-verified |
| Caller forgery | No `nitrogenKgHa`/`phosphorusKgHa`/`potassiumKgHa` caller argument is consumed; `apply_manure` scales state soil values only (`tools/registry/manure.ts:180-195`). | source-verified |
| Invariant | Field nutrient state persists in `state.fields`; the work order is synchronous, not queued. | source-verified |
| Recoverable | Prohibition is efficacy/violation based, non-destructive; variance lifts the winter ban when state-issued. | source-verified |

## Findings touching this stage

- **M-06 (Low, open)** — prompt identity premise stale (three distinct tables).

## Source anchors

`manure-application.ts#manureSetbackCheck`, `#manureWinterSpreadAssessment`, `#MANURE_SETBACK_M`, `#MANURE_SETBACK_FT`; `manure-storage.ts#applyFinishedCompost`; `soil-amendments.ts#applySoilAmendment`.

Persona/evidence: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-application.ts gates`, `agronomy.ts winter gate`. No dispatcher probe, live provider, `bun test` or full suite was run.
