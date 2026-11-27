# Stage 2 — Zone factor

## Question

Does `zoneFactor` reflect the real per-zone effect on the whole-field multiplier?

## Intended contract (docs)

`lat.md/scheduler.md#Coverage encoding and zone commits` (line 23): `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor` computes `factor^(zoneAcres/orderAcres)` so committing every zone composes to the legacy whole-field multiplier, and `applyProportionalFieldEffect` applies it to field effects. `lat.md/engine-support.md#Zone commits and spatial health` (line 57) names `applyZoneCompletion` and `applyZoneDECommit` as the commit path; `lat.md/engine-support.md#Memory and physics` (line 23) names `planZoneOperation` as the zone physics helper.

## What works

- The exponent math is correct and live. `zoneFactor(legacy, fraction) = legacy ** fraction` (`zone-commit.ts:43-46`) is called from `applyProportionalFieldEffect` at lines 117–150. Probe: two 20-acre zones give `0.5^0.5 × 0.5^0.5 = 0.5000000000000001` (float noise only).
- The function has one live caller chain: `scheduler/index.ts#runScheduler:452 → zone-commit.ts#applyZoneCompletion:81 → #applyProportionalFieldEffect:94 → #zoneFactor:43`. It is not an orphan.
- Edge inputs are sane: `zoneFactor(0.5, 0) = 1`, `zoneFactor(0.5, 1) = 0.5`, and non-positive legacy factors are returned unchanged (probe `composition.ts`).
- Fraction is acres-based (`zone.acres / order.acres`, `zone-commit.ts:78-79`), so equal-area zones compose cleanly.

## What is broken or missing for an AI agent

- **The `factor` argument is hardcoded, not derived from the legacy whole-field effect.** `applyProportionalFieldEffect` uses `0.5` for till residue (`zone-commit.ts:117`), `0.9/0.5` for weed seedbank (`:118`, `:150`), `0.7` for phosphorus (`:120`), `0.6` for mulch (`:132`), `0.9` for roll (`:141`). The live legacy path `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` instead uses `tillagePolicyFor(field).residueRetention` (`:1103`, `:1164`) and `mechanicalSeedbankAfter(seedbank, weedToolDecision(...).efficacy, false)` (`:1051-1089`). The composition therefore only matches the legacy multiplier for conventional tillage and a full-efficacy weed pass.
- **Observed mismatch (probe `final.ts`):** reduced-till field, zoned till composes residue `1000 → 500`, but the legacy whole-field completion yields `650` (`residueRetention 0.65` from `tillage-policy.ts:32-37`). `match: false`.
- **Observed mismatch (probe `weed.ts`):** seedbank `0.3`, weeder on medium weeds, zoned weed composes to `0.15` (`0.3 × 0.5`) while the legacy whole-field path yields `0.2175` (`0.3 × (1 − 0.5×0.55)`). `match: false`.
- **Effects other than the multiplier are dropped in the zoned path.** Legacy till also applies compaction relief, soil organic matter, `plowRequiredNext` clearing, and failed-stand clearing (`crop-operations.ts:1091-1179`); the zoned path only updates residue/weed/phosphorus plus stamps (`zone-commit.ts:111-128`). The "whole-field multiplier" is therefore only partially reproduced.
- The agent has no way to read `zoneFactor` or the composed multiplier — it is not in the observation (stage 1) and not exported on any public barrel (grep of `src/farmbench/public/**` found no zone-commit export).

## Fix

1. Stop hardcoding factors in `src/farmbench/engine/scheduler/zone-commit.ts#applyProportionalFieldEffect`. Pass the legacy whole-field factors into `applyZoneCompletion` (e.g. via `order.effectData` or an explicit argument) computed from `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor(field).residueRetention` for till and from `application-constraints.ts#weedToolDecision` + `#mechanicalSeedbankAfter` for weed, so `factor^(Σ fraction) === legacyFactor` by construction for every configuration.
2. Mirror the remaining legacy field effects (compaction, organic matter, plow flag, failed-stand clearing) in the zoned path, or route the zoned path through the same completion helper with a per-zone area fraction.
3. Add a metamorphic regression test asserting zoned composition equals whole-field completion for each `TILLAGE_POLICIES` entry and each weed stage/tool decision, and expose the composed multiplier in the observation.

## Evidence citations

`src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor:43-46`, `#applyProportionalFieldEffect:94-179`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1000-1180`; `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES:23-60`, `#tillagePolicyFor:68-72`; `src/farmbench/engine/application-constraints.ts#weedToolDecision:714-769`, `#mechanicalSeedbankAfter:772-783`; `--seed 1` probe fields `zoneFactorHalfHalf`, `reducedTill`, `composition`, `zonedWeedSeedbank`.
