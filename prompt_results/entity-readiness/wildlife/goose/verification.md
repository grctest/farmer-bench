# Verification — goose pressure

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe, no `bun test`, no full check chain and no live model provider were run.

## Method

1. Read the required non-test `lat.md/` design documents (all files directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current behaviour was taken only from the current tree; `plans/` and `deferred/` were not consulted.
2. Re-derived the implementation path from `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → tick/Night → observation → ledger/invariants.
3. Traced every goose-relevant helper by `rg` across `src/` and confirmed it has a live caller (no zero-caller anchors).
4. Performed source-derived arithmetic for the economic checks; did not execute any runtime or dispatcher probe.

## Source symbol anchors

| Anchor | File present | Exported | Used by (live caller) | Evidence class |
|---|---|---|---|---|
| `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` | yes | yes | `wildlifePressure`, `wildlifeFieldFactor`, `observe.ts`, `observe-alerts.ts` | source-verified |
| `#wildlifePressure` | yes | yes | `wildlifeFieldFactor`, `wildlifeObservation`, `get_wildlife_status`/install fallback | source-verified |
| `#MAX_WILDLIFE_DAMAGE_SHARE` | yes | yes | `wildlifeFieldFactor`, `observe.ts`, threshold cap | source-verified |
| `#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | yes | yes | `economicThresholdForSpecies`, `installWildlifeControl`, `observe.ts` | source-verified |
| `#wildlifeFieldFactor` | yes | yes | `agronomy.ts` lines 1700, 2198; `observe-alerts.ts` 4586; `registry/wildlife.ts` 219 | source-verified |
| `#economicThresholdPressure` (`pests.ts`) | yes | yes | `economicThresholdForSpecies` | source-verified |
| `#WILDLIFE_CONTROLS` | yes | yes | catalogue, install, damage remaining, observation projections | source-verified |
| `#installWildlifeControl` | yes | yes | `registry/wildlife.ts#wildlifeToolEntries` install handler | source-verified |
| `#wildlifeObservation` | yes | yes | `scout_wildlife` handler; tests | source-verified |
| `#wildlifeAlerts` | yes | yes | `observe-views.ts` alert fan-in | source-verified |
| `#runTick` (`tick.ts`) | yes | yes | `systems.ts`, runner tick loop | source-verified |

## Tool registry trace

| Check | Result |
|---|---|
| `scout_wildlife` registration | one entry, order 91.1, domain `field_work`, phase `M/A/E`, no prerequisite | 
| `install_wildlife_control` registration | one entry, order 91.2, phase `M/A/E`; hand-written schema via `schemaWithExtraArgs` (adds `advisoryOnly`) | 
| `get_wildlife_status` registration | one entry, order 91.3, phase `*`, `readOnly: true` | 
| Duplicate registration | none (`TOOL_BY_NAME` throws on duplicates) | 
| Provider visibility | `providerVisibleTools()` admits all three (no `placeholder`, no `agentSafe:false`) | 
| Schema parity | `fieldId`/`field_id`, `controlId`/`control_id` present via `input-schema-fallbacks.json`; `noiseMultiplier` present on scout; `advisoryOnly` on install; `enforcePayback` drift noted (WLD-GOOSE-04) | 
| Phase availability | `isToolAvailableInPhase` normalizes `M/A/E` codes; status `*` | 
| State availability | no `available` / `prerequisite` on any of the three | 
| Dispatcher reachability | `invokeTool` → `normalizeToolArgKeys` → `validateToolArgs` → handler; no path blocks a valid `fieldId`/`controlId` call | 
| Unknown-origin references | all three names exist in `tool-codes.ts` allowlists where applicable; `BELOW_ECONOMIC_THRESHOLD`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `NO_WILDLIFE_OBSERVATION` are declared | 

## Tick / persistence trace

| Check | Result |
|---|---|
| Agronomy tick caller | `createAgronomySystem` (agronomy.ts) runs inside `runTick` (`CANONICAL_SYSTEM_ORDER` index 4) | 
| Damage mutation | `fieldPestQuality` → `advanceCropStandTick` → `biologicalYieldPerAcre`/`qualityHistory` | 
| Harvest caller | `applyHarvestCompletion` (crop-completion-harvest.ts) consumes the stand; lot inherits quantity/quality | 
| Persisted wildlife state | `field.wildlife.controls`/`observations` (field-state.ts) | 
| Invariants | `assertStateInvariants` → `assertCropAnimalCareState` bounds controls/observations/values/ids | 
| Ledger / NAV | control cost posts `crop_protection`/`cash`; cash recomputed from ledger; NAV via `computeNav` | 
| Night / community | `communityComplaintsNight` reads `wildlifeCropDamageNightSignals` (fresh observation only) | 

## lat.md references checked

| Reference | Resolved |
|---|---|
| `lat.md/precision-agronomy.md` (Vertebrate pests; Seeded pressure; Reachability) | yes |
| `lat.md/crops.md` (Yield and harvest) | yes |
| `lat.md/weather.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/state-seams.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/scoring.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Evidence class ledger

| Class | Count / use |
|---|---|
| `source-verified` | all stage matrices and all open findings |
| `runtime-probed` | 0 (no probe authorized/executed) |
| `committed-artifact` | 0 treated as current proof |
| `historical` | prior placeholder report contents only (replaced) |

## Summary

- Source anchors checked: 11 core anchors; all present and exported; no zero-caller anchor.
- Tool registrations: 3; duplicates: 0; provider-hidden: 0.
- Open findings: 7 (2 High, 1 Medium, 4 Low).
- Runtime success claims: none made; fixed-seed dispatcher and 365-day terminal behaviour remain unverified.
