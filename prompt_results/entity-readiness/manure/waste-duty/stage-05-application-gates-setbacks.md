# Stage 5 — Application gates and setbacks — Waste duty

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `apply_manure` (`tools/registry/manure.ts`) / `manage_manure action:apply`; engine-derived nutrients only. | source-verified |
| Gates | `manureSetbackCheck` with `MANURE_SETBACK_M` water 30 / well 30 / house 90 m (`manure-application.ts:560-564`) and `MANURE_SETBACK_FT` 200/50/800 ft (`:574-576`); breach cuts efficacy and records `manure_runoff`. | source-verified |
| Winter | `manureWinterSpreadAssessment` + `manureVarianceActive` gate frozen-ground spreading (`manure-storage.ts:947-963`). | source-verified |
| Effective | `calculateManureNutrients` → efficacy scaling → `applyNutrients` into field soil (`:965-997`). | source-verified |
| Caller forgery | No caller nutrient keys consumed; `apply_manure` scales state soil values (`tools/registry/manure.ts:180-195`). | source-verified |
| Invariant/recovery | Field state persists; work order synchronous; prohibition non-destructive. | source-verified |

Findings: **M-06** (Low, stale premise). Anchors: `manure-application.ts#manureSetbackCheck`, `#manureWinterSpreadAssessment`; `manure-storage.ts#applyFinishedCompost`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-application.ts gates`, `agronomy.ts winter gate`. No dispatcher probe, live provider, `bun test` or full suite was run.
