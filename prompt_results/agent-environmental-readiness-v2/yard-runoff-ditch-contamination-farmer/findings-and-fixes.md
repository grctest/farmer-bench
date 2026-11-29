# Findings and fixes — yard-runoff ditch-contamination farmer

All findings are **source-verified** against current `src/` on 2026-11-28. No dispatcher runtime probe was authorized; no `runtime-probed` claims. Severity per prompt §5. Every finding has an exact file/symbol fix and positive/negative regression scenarios.

## Y-F1 — HIGH — Hardcoded containment neutralises routing at its only live call site

**Finding.** `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting:676-694` computes a genuine `routedToDitch`/`contaminationRisk`, and `drainageNightEffects:760-764` forwards the inputs verbatim — but the only Night caller, `src/farmbench/engine/automation.ts#advanceDrainageNight:201-232`, passes `yardRunoffTowardDitch: false, contained: true` as literals at `:219-220`. Exhaustive search confirms one caller of `yardRunoffRouting` and one of `drainageNightEffects`. Therefore `routedToDitch` is always false and `contaminationRisk` always 0 in a real run; `effects.yardRunoff` is never read by that caller. This is the suspected dead/advisory seam and it reproduces exactly.

**Fix.** In `advanceDrainageNight`, derive the two inputs from persisted state rather than literals — e.g. `yardRunoffTowardDitch: yardRoutesToDitch(state)` from an asset/yard record (`src/farmbench/catalog` infrastructure `ditch` proximity + a yard containment flag) and `contained: yardContained(state)`. Then consume `effects.yardRunoff`: when `routedToDitch && contaminationRisk > 0`, call `community.ts#recordNeighbourComplaint` with `kind:'runoff'` (idempotent per day/year via a stamp) so standing and a specific alert move.

**Positive regression.** An uncontained yard beside a ditch on a ≥20 mm rain day produces a `routedToDitch:true` effect, one runoff complaint, a standing debit and an alert naming the containment tool.
**Negative regression.** A contained yard or a dry day produces no complaint and no standing change; a caller-supplied `contained` boolean cannot override persisted state.

## Y-F2 — MEDIUM — No enabling yard-status readout for containment / ditch distance / last rain

**Finding.** Tool search finds rain via `get_field_microclimate` (`tools/registry/observability.ts:2141-2211`) and `forecastWeatherWithConfidence`, and generic incident containment via `tools/registry/emergency-response.ts:106-113`, but no tool returning a yard's `contained`, `ditchDistanceM` and `lastRainMm` together. `get_herd_guide` (`tools/registry/housing.ts:738-748`) is a housing-economics bulletin only.

**Fix.** Add a provider-visible read-only `get_yard_status` tool in `src/farmbench/tools/registry/` that projects persisted yard containment, ditch proximity and last rain (from `weatherForRunDay`) plus `contaminationRisk` computed through `yardRunoffRouting`, naming the enabling containment tool.

**Positive regression.** Agent sees `contained:false`, `ditchDistanceM` and last rain before choosing to contain. **Negative regression.** Missing yard/ditch state yields an explicit neutral/read-only result, not a forged `contained:true`.

## Y-F3 — MEDIUM — Conveyance share is read-only, not applied in live sediment settlement

**Finding.** `waterwayConveyanceShare` (`tile-drainage.ts:354-358`) is applied only inside `waterwaySedimentLossForField` (`:633-648`), whose sole caller is the read-only observability tool (`tools/registry/observability.ts:2252`). Live settlement in `engine/agronomy.ts:993-1002` calls raw `waterwaySedimentLossKgHa` (`:608-626`) and posts erosion/soil loss without the conveyance multiplier.

**Fix.** In `agronomy.ts:993`, call `waterwaySedimentLossForField({field: drainage, runoffMm: runoffDepthMm, slopePct})` so the same share prices live soil loss, and remove the duplicate raw-helper call (or share one helper in `tile-drainage.ts`).

**Positive regression.** A maintained waterway (share near 1) loses less settled soil than a degraded one at equal rain/slope. **Negative regression.** A field with no waterway (`fraction 0`) produces zero conveyance and unchanged settlement; no second soil debit is posted.

## Now-fixed / resolved

- **None.** The prompt's suspected hardcode is current. Helper math (`yardRunoffRouting`, `waterwayConveyanceShare`, `waterwaySedimentLossKgHa`), the Night maintenance posting (`automation.ts:235-264`) and the separate manure-runoff→complaint path (`tools/registry/manure.ts:503-614`) are live and are **not** findings — they simply are not connected to yard routing.
