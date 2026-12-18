# Stage 2 — Hidden pressure

**Question:** does `wildlifePressure` draw per-species pressure that never leaves the engine?

**Stage verdict: PARTIAL.** The raw draw object is never returned by a tool, but a tool handler falls back to it when a sighting is stale and publishes values derived from it.

## Design intent

`lat.md/precision-agronomy.md#Vertebrate pests` (line 75–77): seeded vertebrate pressure is an opt-in field model; hidden pressure stays authoritative after sightings go stale; the field factor feeds `fieldPestQuality` as an optional trailing factor. `#Seeded pressure` (83–85): triangular seasonal band, rounded to two decimals, zero for non-host crops, no out-of-season baseline.

## Source evidence

| Claim | Status | Citation |
|---|---|---|
| Per-species 0..1 pressure from the `wildlife` stream | source-verified | `src/farmbench/engine/wildlife.ts#wildlifePressure` lines 202–229 |
| Seasonal band, 2-decimal rounding, zero for non-host crop, no baseline | source-verified | `wildlife.ts` lines 217–226 (`seasonal = max(0, 1 - distance/spread)`, `Math.round(raw*seasonal*100)/100`) |
| Damage factor is 1 without the seam | source-verified | `wildlife.ts#wildlifeFieldFactor` lines 510–512 |
| No tool returns the `wildlifePressure()` object itself | source-verified | grep of `wildlifePressure` under `src/`: only `wildlife.ts` internal callers plus `tools/registry/wildlife.ts:208` |
| A tool handler does call `wildlifePressure` on the stale-sighting path | source-verified | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` `get_wildlife_status` invoke, lines 204–208: `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, state.clock, field))` |
| Engine install path also falls back to hidden pressure | source-verified | `wildlife.ts#installWildlifeControl` lines 691–695 |

## Live caller chains

1. **Engine settlement (intended):** `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1742`) → `wildlifeFieldFactor` → `wildlifePressure` → `uniform`. This is the authority that turns hidden pressure into yield loss; no tool sees the raw vector.
2. **Observation (intended):** `scout_wildlife` (`tools/registry/wildlife.ts:60`) → `wildlifeObservation` → `wildlifePressure`, published only as bounded noisy values.
3. **Tool leak path (findings F1/F3):** `get_wildlife_status` (`tools/registry/wildlife.ts:204–208`) and `install_wildlife_control` (`engine/wildlife.ts:691–695`) → `wildlifePressure` when no fresh observation exists → `wildlifeTreatmentDecision` → published economics / payback refusal.

## What works

- Pressure is private in shape: no public tool response contains the per-species hidden vector under any key.
- The hidden draw remains authoritative for damage after sightings go stale (`wildlifeFieldFactor` line 515), matching the documented contract.
- `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (line 152) caps aggregate damage.

## What is broken

- The tool-layer fallback at `tools/registry/wildlife.ts:208` means the "hidden" draw drives agent-visible numbers whenever a seam exists but no fresh sighting exists. See [06-leak-check.md](06-leak-check.md) and findings F1/F3.

## Fix

Remove `wildlifePressure` from `tools/registry/wildlife.ts` imports and the `decisionValues` fallback (line 208); let `decisionValues = observation?.values` only. In `engine/wildlife.ts#installWildlifeControl`, remove the hidden fallback at lines 695 and require a fresh sighting (or use a stale observation with an explicit advisory basis) before applying the default payback gate. Keep `wildlifePressure` as an engine-only authority consumed by `wildlifeFieldFactor` and `wildlifeObservation`.
