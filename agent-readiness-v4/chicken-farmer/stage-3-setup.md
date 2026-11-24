# Stage 3 — Setup (v4)

## Intended behavior

`manage_poultry` should expose `register`, `set_eggs`, `place`, `light`, `molt`, `status`; `registerPoultryCycle` opts a herd in, `setIncubatorEggs` books eggs, `advanceHatcheryNight` resolves a seeded hatch at Night, and `placeChicks`/`advanceLayerProgramNight`/`startForcedMolt` drive the cycle (`lat.md/livestock.md#Livestock`, `prompts/01-chicken-farmer.md` §4).

## Current state

**Works.** All actions are registered through `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` and their arguments appear in generated schemas. Owner-only Night passes call the hatchery and layer seams (`src/farmbench/engine/labor-system.ts#runNightDomainPasses:538`, called at `:598`), so a workerless chicken farm can hatch without hiring (CF-2). `setIncubatorEggs` (`poultry.ts:122`) and `advanceHatcheryNight` (`poultry.ts:172`) settle into a seeded batch; `placeChicks` (`:239`) and `startForcedMolt` (`:325`) mutate real state. The Night layer pass no longer decays stored egg units (`:389`+, CF-9 fixed).

**Broken/missing — CF-18 (High, still-open; source-verified, runtime not re-probed).** `registerPoultryCycle` (`src/farmbench/engine/poultry.ts:98-119`) still sets `batches: []`, and `layerProductionFactor` (`:375-386`) returns `{layingHead: 0, multiplier: 0}` when no batch is in the `laying` phase. The only route to `laying` remains hatch (21 days) + rear (126 days) ≈ 147 days. An agent that registers the opening mature flock as documented therefore silences its egg output for most of the season. The v3 fix proposal is unchanged and still unapplied.

## Exact fix

In `registerPoultryCycle` (`poultry.ts:98-119`), seed a `laying` batch from live mature layer head when `batches` is empty (`birdCount: herd.head`, `photoperiodHours: 14`, `shellQualityPct: 96`, current placement day); or make `layerProductionFactor` fall back to full output for a registered layer herd with no batches, applying zero only once a batch exists but is not yet laying. Add a regression that a registered opening flock lays near the unregistered rate.

## Verdict

Setup is fully wired, but the documented registration step is still an economic trap.
