# Findings and fixes — Vole pressure (re-verified 2026-11-28)

Scope: only `vole` and its controls. Claims re-derived from **current source** at HEAD `b170effb`; evidence is `source-verified` unless a row says otherwise. No dispatcher probe was run. Severity follows the prompt rubric. Five prior findings no longer reproduce and are listed as resolved.

## Open findings

### WLD-vole-02 — High — OPEN — seasonal-pressure formula is stale in the prompt

**Current source:** `wildlife.ts:197-224` computes `values[id] = round(uniform(seed,'wildlife',day,phase,index) × seasonal × 100)/100` with `seasonal = max(0, 1 − |day − peakDay|/spreadDays)` (`:220`). A comment at `:218-219` explicitly rejects a 0.25 baseline; `lat.md/precision-agronomy.md:69-71` documents the same triangular band "with no out-of-season baseline". The prompt's `0.25 + 0.75×…` form is not implemented anywhere.
**Fix:** correct the prompt text (and any derived cheat sheets) to the triangular-band form; do not change the engine.
**Positive regression:** fixed-seed planted host field at day 30 yields the seeded draw rounded to 2 dp.
**Negative regression:** day ≥150 or non-host crop yields exactly 0, matching the design doc.

### WLD-vole-01 — Medium — OPEN — stale damage cap

**Current source:** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:147`), justified at `:143-146` as just under the 0.185 sum of per-species bands; `lat.md/precision-agronomy.md:71` publishes 0.18. The prompt says 0.4.
**Fix:** update the prompt to 0.18 (or recalibrate per-species damage with a documented change).
**Positive regression:** stacked pressure floors the factor at 0.82.
**Negative regression:** no factor below 0.82 is producible from the published bands.

### WLD-vole-06 — Low — OPEN — observation caps are module constants, not state-derived

**Current source:** `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`:132`), `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` (`:135`), `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` (`:141`) are module constants; state contributes only the clock-based age filter (`:489-505`, `:717-724`).
**Fix:** reword the prompt to "module-bounded with state age filtering".
**Positive regression:** age-filtered observations never exceed 12.
**Negative regression:** a 13th fresh scouting record returns `RECORD_CAP_EXCEEDED`.

### WLD-vole-10 — Low — OPEN — display-name drift

**Current source:** `WILDLIFE_PROFILES.vole.name` is `'Voles'` (`wildlife.ts:60`), not the prompt's `'Vole'`. Numeric identity (peak 30, spread 120, window 0–365, 0.05/animal-day) matches.
**Fix:** align the prompt's display label with the catalog.
**Positive regression:** observation/alerts print the catalog name for the species.
**Negative regression:** no hidden alias maps `Vole` to a different profile.

## Resolved since the prior audit (verified against current source)

| Prior ID | Prior claim | Current resolution | Evidence |
|---|---|---|---|
| WLD-vole-09 (High) | `enforcePayback` read by handler but rejected by both exported schemas | **Resolved.** `tools/registry/wildlife.ts:111-117` declares `inputSchema: schemaWithExtraArgs('install_wildlife_control','field_work',{advisoryOnly:{type:'boolean'}})`; `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS`, which include `advisoryOnly` and `enforcePayback` (`input-schema-fallbacks.ts:707-708`); `BOOLEAN_TOOL_ARGS` types both (`:935,973`); `TOOL_REGISTRY` uses the declared schema directly (`registry.ts:591-607`); `validateToolArgs` reads `validationInputSchema ?? inputSchema` (`tool-validation.ts:59`). | source-verified (committed-artifact: earlier fix commits are dated evidence only) |
| WLD-vole-05 (Medium) | payback advisory by default | **Resolved.** `tools/registry/wildlife.ts:125-131` passes `requireEconomicPayback: input['advisoryOnly'] !== true`; `wildlife.ts:633-635` refuses `BELOW_ECONOMIC_THRESHOLD` by default. `economicPaybackAdvisoryOnly` is now true only when the caller opts out (`:691`). | source-verified |
| WLD-vole-03 (Medium) | damage path used 10-day exposure, decision path 120-day exposure | **Resolved.** `wildlifeExposureDaysForSpecies` (`:299-306`) and `economicThresholdForSpecies` (`:310-327`) are the single authority; both the damage floor (`:480`) and `wildlifeTreatmentDecision` (`:364-369`) call them. Vole floor ≈ `1400/(100000×1×0.62) = 0.023` on both paths. | source-verified |
| WLD-vole-04 (Medium) | per-acre benefit reported while cost is acre-scaled | **Resolved.** `wildlifeTreatmentDecision` returns `preventableLossCents`/`netBenefitCents` scaled by acres (`:344-345,381-388`); install echoes them (`:684-689`); status echoes them (`tools/registry/wildlife.ts:196-197,227-228`). | source-verified |
| WLD-vole-08 (Low) | all-zero scout created the damage seam | **Resolved.** `recordWildlifeObservation` returns `{ok:true, state}` unchanged when the field has no seam and every value is 0 (`:725-730`). | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-vole-02 | High | OPEN — prompt formula stale |
| WLD-vole-01 | Medium | OPEN — prompt cap stale |
| WLD-vole-06 | Low | OPEN — cap wording drift |
| WLD-vole-10 | Low | OPEN — display-name drift |
| WLD-vole-03/04/05/08/09 | — | RESOLVED in current source (see above) |

No source defect blocks the vole core loop. Technical support is source-verified; economic viability remains unproven because no fixed-seed run was authorized.
