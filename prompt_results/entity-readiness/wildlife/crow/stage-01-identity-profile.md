# Stage 1 — Identity and profile (`crow`)

**Verdict: Pass.** All prompt-stated constants for `crow` are present, bounded and reachable in current source.

## Evidence matrix

| Material claim | Evidence class | Source symbol | Gate result |
|---|---|---|---|
| `crow` profile loads as Crows, peak 200, spread 100, vulnerable 40–260, 0.025 damage/animal-day | source-verified | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` (lines 53–62) | Pass |
| Crow hosts are corn/soybean/sunflower | source-verified | `WILDLIFE_PROFILES.crow.crops` (line 56) | Pass; host corn/soybean exist in opening |
| `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` | source-verified | `wildlife.ts#MAX_WILDLIFE_DAMAGE_SHARE` (line 152) | Pass; bounded just under 0.185 sum of bands |
| `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100,000` | source-verified | `wildlife.ts#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (line 155) | Pass |
| `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` | source-verified | `wildlife.ts#MAX_WILDLIFE_CONTROLS_PER_FIELD` (line 137) | Pass; enforced in `installWildlifeControl` |
| `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` | source-verified | `wildlife.ts#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` (line 140) | Pass; enforced in `recordWildlifeObservation` |
| `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` | source-verified | `wildlife.ts#WILDLIFE_OBSERVATION_MAX_AGE_DAYS` (line 146) | Pass; used by fresh/prune/status helpers |
| Profile is published to agents (not source-only) | source-verified | `src/farmbench/engine/observe.ts#buildObservation` → `wildlife.species[]` (lines 641–651), re-exported at observation top level (lines 4610–4618) | Pass |
| Seed and horizon are coherent for the entity | source-verified | `src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS` (lines 96–98) | Pass for corn/soybean/sunflower; no 730-day requirement |

## Complete trace

- **Public tool/action:** `get_wildlife_status` (read-only, phase `'*'`) and `scout_wildlife`/`install_wildlife_control` (phase `M/A/E`). The identity constants themselves are published by `get_observation` through `wildlife.species`, `wildlife.controls`, `wildlife.maxControlsPerField`, `wildlife.maxDamageShare` and `wildlife.cropValueCentsPerAcre` (source-verified).
- **Exact schema:** `scout_wildlife` and `get_wildlife_status` use generated fallback schemas; `install_wildlife_control` uses `schemaWithExtraArgs('install_wildlife_control','field_work',{advisoryOnly:{type:'boolean'}})` (`tools/registry/wildlife.ts#wildlifeToolEntries`, lines 140–146). Note the `enforcePayback` alias drift recorded as CRW-05.
- **Registration and availability predicate:** exactly one spread of `wildlifeToolEntries` into `TOOL_REGISTRY` (`tools/registry.ts#orderedTools`, line 155); `TOOL_BY_NAME` throws on duplicates (lines 908–917); all three entries have no `placeholder`/`agentSafe:false` and no `available`/`prerequisite` gate, so `providerVisibleTools()` and `availableToolsForState()` expose them (lines 962–970, 1054–1088). Verified by source; runtime availability was not re-probed.
- **Handler:** `wildlifeToolEntries` handlers (lines 37–128, 147–177, 190–283).
- **Engine mutation:** none from identity reads; scouting/install mutate `field.wildlife` (see stages 2, 5).
- **Scheduler/Night caller:** none required for constants; the Night consumer of crow pressure is `community.ts#wildlifeCropDamageNightSignals` (line 1335).
- **Persisted state and invariants:** `WildlifeFieldState` seam on `FieldState` (`state/field-state.ts`, lines 218–219, 356–360); no wildlife-specific invariant in `state/invariants.ts` (no matches), so the bounded caps are the guard.
- **Observation/alert:** catalogue and species published in `buildObservation`; enabling tool validated via `validateRegisteredToolReference` (observe.ts lines 4610–4618).
- **Ledger/NAV settlement:** none at identity stage; control cost posts to `crop_protection`/`cash` only at install (stage 5).
- **Exact source symbol:** `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES`, `#WILDLIFE_IDS`, `#WILDLIFE_CONTROLS`, and the five bound constants listed above.

## Findings

No source defect at this stage. All eight identity/bound claims are **source-verified**.
