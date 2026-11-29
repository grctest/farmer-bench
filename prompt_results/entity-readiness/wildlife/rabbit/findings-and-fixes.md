# Findings and fixes — Rabbit pressure (re-verified 2026-11-28)

Scope: only `rabbit` and its controls. Claims re-derived from **current source** at HEAD `b170effb`; evidence is `source-verified` unless stated. No dispatcher probe was run. Five prior findings no longer reproduce.

## Open findings

### WLD-rabbit-02 — High — OPEN — seasonal-pressure formula is stale in the prompt

**Current source:** `wildlife.ts:197-224` computes `round(uniform(seed,'wildlife',day,phase,index) × max(0,1−|day−60|/110) × 100)/100` (`:216-221`). Comment `:218-219` rejects a 0.25 baseline; `lat.md/precision-agronomy.md:69-71` documents the same triangular band "with no out-of-season baseline". The prompt's `0.25 + 0.75×…` form is not implemented.
**Fix:** correct the prompt text; do not change the engine.
**Positive regression:** fixed-seed planted host field at day 60 yields the seeded draw rounded to 2 dp.
**Negative regression:** day ≥170 (and, for damage, day >90) yields 0, matching the design doc.

### WLD-rabbit-01 — Medium — OPEN — stale damage cap

**Current source:** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:147`), justified at `:143-146`; `lat.md/precision-agronomy.md:71` publishes 0.18. The prompt says 0.4.
**Fix:** update the prompt to 0.18 or recalibrate with a documented per-species change.
**Positive regression:** stacked pressure floors the factor at 0.82.
**Negative regression:** no factor below 0.82 is producible.

### WLD-rabbit-06 — Low — OPEN — observation caps are module constants

**Current source:** 4 controls (`:132`), 12 observations (`:135`), 30-day max age (`:141`) are module constants; state only supplies the clock age filter (`:489-505`, `:717-724`).
**Fix:** reword the prompt to "module-bounded with state age filtering".
**Positive regression:** age-filtered observations never exceed 12.
**Negative regression:** a 13th fresh record returns `RECORD_CAP_EXCEEDED`.

### WLD-rabbit-10 — Low — OPEN — display-name drift

**Current source:** `WILDLIFE_PROFILES.rabbit.name` is `'Rabbits'` (`wildlife.ts:69`), not the prompt's `'Rabbit'`. Numeric profile (peak 60, spread 110, window 0–90, 0.035/animal-day) matches.
**Fix:** align the prompt's display label with the catalog.
**Positive regression:** alerts print the catalog name.
**Negative regression:** no hidden alias maps `Rabbit` to a different profile.

## Resolved since the prior audit

| Prior ID | Prior claim | Current resolution | Evidence |
|---|---|---|---|
| WLD-rabbit-09 (High) | payback flag rejected by both exported schemas | **Resolved.** `tools/registry/wildlife.ts:111-117` declares `schemaWithExtraArgs(...,{advisoryOnly:{type:'boolean'}})`; `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` containing `advisoryOnly`/`enforcePayback` (`input-schema-fallbacks.ts:707-708`); both typed boolean (`:935,973`); `TOOL_REGISTRY` uses declared schema directly (`registry.ts:591-607`); `validateToolArgs` reads `validationInputSchema ?? inputSchema` (`tool-validation.ts:59`). | source-verified (committed-artifacts are dated only) |
| WLD-rabbit-05 (Medium) | payback advisory by default | **Resolved.** `tools/registry/wildlife.ts:125-131` passes `requireEconomicPayback: input['advisoryOnly'] !== true`; `wildlife.ts:633-635` refuses below-threshold installs by default. | source-verified |
| WLD-rabbit-03 (Medium) | damage floor 0.068 vs published 0.024 | **Resolved.** `wildlifeExposureDaysForSpecies` (`:299-306`) = `min(120,90) = 90` for rabbit; `economicThresholdForSpecies` (`:310-327`) is called by both damage (`:480`) and decision (`:364-369`). Floor ≈ `900/(100000×1×0.38)=0.024` on both paths. | source-verified |
| WLD-rabbit-04 (Medium) | per-acre advisory vs acre-scaled cost | **Resolved.** acre-scaled totals in `wildlifeTreatmentDecision` (`:344-345,381-388`), install (`:684-689`) and status (`tools/registry/wildlife.ts:196-197,227-228`). | source-verified |
| WLD-rabbit-08 (Low) | all-zero scout created the seam | **Resolved.** `recordWildlifeObservation` returns unchanged state for all-zero values on an unseamed field (`:725-730`). | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-rabbit-02 | High | OPEN — prompt formula stale |
| WLD-rabbit-01 | Medium | OPEN — prompt cap stale |
| WLD-rabbit-06 | Low | OPEN — cap wording drift |
| WLD-rabbit-10 | Low | OPEN — display-name drift |
| WLD-rabbit-03/04/05/08/09 | — | RESOLVED in current source |

Technical support is source-verified; economic viability remains unproven because no fixed-seed run was authorized.
