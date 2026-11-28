# Deer pressure — findings and fixes (re-verified 2026-11-28)

Scope: only `deer` and its controls. Every claim was re-derived from current source at HEAD `b22a8a34`; evidence labels are **source-verified** unless stated. No dispatcher probe was run, so no runtime success is claimed. Severity follows the prompt rubric.

## WLD-deer-09 — High — OPEN — `enforcePayback` absent from both tool schemas

**Current source:** the install handler reads `input['enforcePayback']` and forwards `{ requireEconomicPayback: ... }` (`src/farmbench/tools/registry/wildlife.ts:122`, added in commit `d65e9624`, 2026-11-28 — **committed-artifact**). The tool declares no hand-written `inputSchema`, so `TOOL_REGISTRY` gives it a closed generated `inputSchema` and a closed `validationInputSchema` (`tools/registry.ts:587-630`). The per-tool key table for `install_wildlife_control` (`tools/input-schema-fallbacks.json`, tools map) lists `controlId`/`control_id`/`fieldId`/`field_id` but **not** `enforcePayback`; the shared `all` key set and `CROSSFIX_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:82-97`) also omit it. Dispatcher validation uses `tool.validationInputSchema ?? tool.inputSchema` (`runner/tool-validation.ts:54`) with `additionalProperties: false`, so a call carrying `enforcePayback` fails `VALIDATION_ERROR` before the handler; a schema-driven provider cannot even express it.
**Fix:** add `enforcePayback` to `TOOL_ARG_KEYS_BY_NAME.install_wildlife_control` (or `CROSSFIX_HANDLER_ARG_KEYS`) and to `BOOLEAN_TOOL_ARGS` in `src/farmbench/tools/input-schema-fallbacks.ts`, then regenerate the closed schemas at `tools/registry.ts:587-630` / `tools/input-schema-fallbacks.json`.
**Positive regression:** a below-threshold install with `enforcePayback: true` passes validation and returns `BELOW_ECONOMIC_THRESHOLD` with unchanged cash/ledger.
**Negative regression:** an above-threshold install with `enforcePayback: true` posts the catalog cost once and reports `economicPayback: true`.

## WLD-deer-02 — High — OPEN — stale seasonal-pressure formula

**Current source:** `wildlife.ts:216-222` draws `uniform(seed,'wildlife',clock.day,phase,index)`, multiplies by `max(0, 1 − |day − 210| / 150)`, rounds to 2 dp, and returns 0 for non-host crops; the comment at `:218-219` explicitly rejects a 0.25 baseline. `lat.md/precision-agronomy.md:69-71` documents exactly this. The prompt's `0.25 + 0.75×max(0,1−|day−210|/150)` would fabricate out-of-season animals.
**Fix:** correct the prompt/derived docs to the stream-addressed triangular draw; do not change the engine.
**Positive regression:** on a planted host field at day 210 the pressure equals the seeded draw rounded to 2 dp and is reproducible for a fixed seed.
**Negative regression:** outside the seasonal band the species value is exactly 0 and `wildlifeObservation` publishes an all-zero record.

## WLD-deer-05 — Medium — PARTIALLY FIXED — payback remains advisory by default

**Current source:** `WildlifeInstallOptions.requireEconomicPayback` is opt-in (`wildlife.ts:562-565`) and only rejects when `=== true` (`:607-609`); successful results carry `economicPaybackAdvisoryOnly: options.requireEconomicPayback !== true` (`:658`). The dispatcher now forwards the opt-in flag (`tools/registry/wildlife.ts:122`, commit `d65e9624`), so the *prior* "dispatcher never sets it" claim is resolved, but the default remains advisory and the flag is schema-blocked (`WLD-deer-09`).
**Fix:** after the schema fix, either default `requireEconomicPayback` to true in the public handler or keep the opt-in but make `economicPaybackAdvisoryOnly` a prominent rejection notice.
**Positive regression:** an explicit enforced below-threshold install is refused with unchanged cash and ledger.
**Negative regression:** an unenforced below-threshold install still posts cost and returns `economicPaybackAdvisoryOnly: true` (documented behavior).

## WLD-deer-01 — Medium — OPEN — stale damage cap

**Current source:** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` at `wildlife.ts:147` (comment: per-species bands sum to 0.185). The prompt's 0.4 is stale.
**Fix:** update prompt/docs to 0.18, or recalibrate the constant with a documented per-species band change.
**Positive regression:** stacked unprotected pressure floors the field factor at 0.82.
**Negative regression:** no single field factor below 0.82 is producible.

## WLD-deer-03 — Medium — OPEN — two economic thresholds

**Current source:** `wildlifeFieldFactor` uses `WILDLIFE_LOSS_EXPOSURE_DAYS = 10` and the cheapest targeting control (`wildlife.ts:386,445-455`), giving a `deer` floor of `900 / (100000 × 0.45 × 0.38) ≈ 0.053`. `wildlifeTreatmentDecision` uses `min(120, vulnerableToDay − vulnerableFromDay)` exposure (`wildlife.ts:319-337`), giving 0.024 (repellent) / 0.067 (deer_fence) — and those are the values the tools publish (`tools/registry/wildlife.ts:179-193, 654-657`). A pressure between 0.024 and 0.053 can be labelled "payback yes" while the damage path is still idle.
**Fix:** share one exposure authority between `wildlifeFieldFactor` and `wildlifeTreatmentDecision` (e.g. export one `economicThresholdForSpecies`).
**Positive regression:** the status threshold equals the pressure at which damage first applies.
**Negative regression:** no pressure band remains where the tool says "payback" but damage is zero.

## WLD-deer-04 — Medium — OPEN — per-acre benefit vs acre-scaled cost

**Current source:** install charges `field.acres × costCentsPerAcre` (`wildlife.ts:593-596`) while `wildlifeTreatmentDecision` reports `netBenefitCentsPerAcre` (`:338-342`) and the tool echoes that per-acre figure (`:654-657`).
**Fix:** scale the decision's loss/benefit by field acres in the tool result, or rename the field to `netBenefitCentsPerAcre` explicitly with a total-benefit companion.
**Positive regression:** a 40-acre install reports total avoided loss comparable to the 40× cost.
**Negative regression:** a large-field install no longer shows positive advisory net benefit while total cash cost exceeds total avoided loss.

## WLD-deer-06 — Low — OPEN — observation caps are module constants, not state-derived

**Current source:** `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` (`:135`), `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` (`:141`), `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`:132`) are module constants; state contributes only age filtering (`:684-688`) and the freshness check (`:465-480`).
**Fix:** reword the prompt from "observation caps are state-derived" to "module-bounded with state-age filtering".
**Positive regression:** an age-filtered record set never exceeds 12 records.
**Negative regression:** a 13th fresh record returns `RECORD_CAP_EXCEEDED`.

## WLD-deer-08 — Low — OPEN — all-zero scout still opens the damage seam

**Current source:** `recordWildlifeObservation` unconditionally creates `field.wildlife` (`:698-705`) even when every observation value is 0; damage remains gated by a planted stand and vulnerable day (`:435-442, 412-424`), so the seam is latent, not damaging.
**Fix:** skip seam creation when all values are 0, or document the opt-in explicitly in the scout tool description.
**Positive regression:** a scout on a planted host field activates the documented damage path.
**Negative regression:** a scout on fallow/out-of-season ground leaves no hidden-pressure seam.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-deer-09 | High | OPEN — schema gap blocks the new enforcement flag |
| WLD-deer-02 | High | OPEN — prompt formula stale |
| WLD-deer-05 | Medium | PARTIALLY FIXED — dispatcher forwards flag; default still advisory |
| WLD-deer-01 | Medium | OPEN — stale 0.4 cap |
| WLD-deer-03 | Medium | OPEN — divergent thresholds |
| WLD-deer-04 | Medium | OPEN — unit mismatch |
| WLD-deer-06 | Low | OPEN — cap wording drift |
| WLD-deer-08 | Low | OPEN — all-zero seam side effect |

## Previously reported, now resolved

| Prior ID | Prior claim | Resolution | Evidence |
|---|---|---|---|
| WLD-deer-05 (High) | "dispatcher handler never sets `requireEconomicPayback`, so payback is advisory-only and cannot be enforced" | **Partially fixed**: handler now forwards `enforcePayback` | commit `d65e9624` (2026-11-28), `tools/registry/wildlife.ts:122` — committed-artifact; residual gaps re-rated WLD-deer-05/WLD-deer-09 |
