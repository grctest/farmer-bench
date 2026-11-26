# Stage 10 — Byproducts and manure

**Stage verdict: Partially functional.** 20 kg/head/day accumulates into `herd.manureKg` and `apply_manure` debits it into field nutrients with setback/nutrient-cap rules. Facility-specific handling and manure labour cost are not modeled, and the beef facility catalog entries have no agent-writable seam.

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `manureKgPerHeadPerDay = 20` for `beef_feedlot` | source-verified | `src/farmbench/engine/calibrated-livestock.ts:50-55`; catalog `animals.json` feedlot `daily_manure_kg_per_head:20` | — |
| Tick accrues `animal.daily_manure_kg_per_head / 4` per tick | source-verified | `src/farmbench/engine/livestock-tick.ts:1087`; `updateLivestock` `engine/livestock.ts:294` | — |
| `apply_manure` debits `herd.manureKg` | source-verified | `src/farmbench/tools/registry/manure.ts:200-220`, `:606`, `:626` | — |
| Setback + nutrient-cap rules live | source-verified | `engine/manure-application.ts:527-668` (`manureSetbackMetres`, `manureSetbackCheck`), `:423` (`calculateManureNutrients`) | — |
| Confinement/open-lot facility changes handling | source-verified (absence) | Catalog rows exist but `manureManagementStatus` reads configured instances `engine/manure-management.ts:73-92`; default standard config has only swine+apiary `:56-66`; no tool writes feedlot instances | FL-06 |
| Manure labour cost modeled | source-verified (absence) | Explicit note `livestock-tick.ts:1088-1089` ("not_modeled"); `apply_manure` description `registry/manure.ts:652` ("application labor, machinery, and cost are not modeled") | FL-10 |
| Manure quantity distinct from bedding | source-verified | Bedding draw separate `livestock.ts:381-449` (`straw-bedding`); `herd.manureKg` separate accumulator `livestock.ts:294` | — |

## Full trace

- **Public tool / exact schema.** `apply_manure` (`tools/registry/manure.ts:647-654`, domain `field_work`, phase `*`) with `herd_id`, `field_id`, `manure_kg`, `application_method`, optional setback fields; `sell_bulk_lot` (`:659`) for a bulk kg lot. Fallback keys `manureKg`, `applicationMethod`, `permanentVegetatedBufferFt` etc. present (`input-schema-fallbacks.ts:232-248`).
- **Registration / availability.** Single each; no `available` predicate on `apply_manure` (works from any herd's accumulated manure).
- **Dispatcher path.** Standard; caller `animal_unit_capacity` explicitly ignored (`manure.ts:652` description, handler at `:292`).
- **Handler.** `applyManure` `manure.ts:176-668`: validates quantity against `herd.manureKg` `:200-220`; resolves profile `manureProfileIdForSpecies` `:416`; computes nutrients `calculateManureNutrients` `:423`; setback check `manureSetbackCheck` `:597`; winter rule `manureWinterSpreadAssessment` `:172`; updates field N/P/K and herd manure `:600-626`; records application for compliance.
- **Engine mutation.** `herd.manureKg += head × 5 kg/tick` in `updateLivestock` `livestock.ts:294` from `animal.daily_manure_kg_per_head/4` (`livestock-tick.ts:1087`) = 20 kg/head/day.
- **Scheduler / Night caller.** Tick accrual every phase (`createLivestockSystem` standard set); Night MMP fee quote via `manureManagementStatus` in compliance (`tools/registry/compliance.ts:72,683`).
- **Persisted state + invariants.** `herd.manureKg`, `field.soil`, `extendedSystems.compliance.manureApplicationRecords`, `state.housings` (pen). Manure invariants `engine/state/manure-invariants.ts`, `manure-state.ts`.
- **Observation / alert.** `get_mmp_status` (`compliance.ts:665`) reports AU, classification, fees, record count; `get_nmp_status` (`:586`) for nutrients; unsafe applications allowed with fines and recorded for inspection.
- **Ledger / NAV.** No ledger posting for manure generation or application labour (FL-10); field nutrient value affects future crop yield/NAV; MMP fees quoted and charged through compliance path when configured.
- **Exact symbols.** `SPECIES_LIFECYCLE_BASELINES.beef_feedlot` `engine/calibrated-livestock.ts:50`; `advanceHerdForTick` `engine/livestock-tick.ts:536` manure rate `:1087`; `updateLivestock` `engine/livestock.ts:175` accumulation `:294`; `applyManure` `tools/registry/manure.ts:176`; `manureManagementStatus` `engine/manure-management.ts:69`; `manureSetbackCheck` `engine/manure-application.ts:597`.
- **Evidence class:** source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | `apply_manure` and `sell_bulk_lot` registered once. |
| Reachable | Pass | Requires accumulated manure and a field; caller capacity override ignored. |
| Executed | Pass | Field nutrients and herd manure updated in source. |
| Effective | Partial | Quantity/nutrients live; facility handling and labour cost absent (FL-06, FL-10). |
| Observable & recoverable | Pass | MMP/NMP status, setback codes, fines recorded. |
| Settled & durable | Pass | Manure quantity persists across phase/year boundary (tick accumulator). |
| Repeatable & economical | Partial | Second pen accrues independently; economics not fully priced. |
