# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/22-regenerative-no-till-cover-crop-farmer.md` §3.1 asks for `get_field_status`, `get_field_budget`, `get_crop_guide` and rotation/soil history so the agent can see which fields are eligible for no-till.

## Current state

**Works (source-verified, runtime not re-probed).** `get_field_status` returns a rich field row including `soil` N/P/K/pH, `compaction` (`src/farmbench/tools/registry/observability.ts:193`), `tillageSystem` (`:232`), `erosionLossKgHa` (`:215`), `blightPressure` and `cropQuality` (`:237-239`), and truncated `fieldHistory` (`:240-246`). `get_observation` additionally publishes `tillageSystem`/`intercropCompanion` (`src/farmbench/engine/observe-views.ts:1150-1167`). `get_crop_guide` publishes stages/GDD targets and bulletin guidance (`observability.ts:640-719`).

**Broken/missing.** RNV-2: the `get_field_status` row still omits `amendmentCount`, `intercropCompanion`, `residueKgHa` and `soilNitrateKgHa`, which exist on the observation path. There is no `eligibleForNoTill` flag. `cropPlanBudget` is explicitly `assumptionOnly` (`src/farmbench/engine/crop-plan.ts:50-52`), so the "budget" is caller arithmetic, not a priced plan (RN-9).

## Fix

Share one regenerative projection helper between `buildObservation` and `getFieldStatus`; add `eligibleForNoTill`; label the budget as assumptions in the tool payload (already internally labelled). See RNV-2 and RN-9 in `findings-and-fixes.md`.

## Verdict

Orientation is workable but still split across two tools; the agent must consult `get_observation` for the full regenerative picture.
