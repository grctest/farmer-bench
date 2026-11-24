# Stage 4 — Harvest (v4)

## Intended behavior

`prompts/24-root-crop-storage-farmer.md` §3.4 asks for `harvest_field` into graded lots with `potatoBlightQuality`/`potatoCureOutcome`/`sugarBeetQuality` effects and harvest damage/rock ingestion.

## Current state

**Works (source-verified, runtime not re-probed).** Harvest overlays compute potato blight/cure and sugar-beet quality with storability, curing days and initial storage loss (`src/farmbench/engine/crop-quality.ts:184-216,364-381`; RC2). Rock-ingestion and header-mismatch outcomes are wired into production (`src/farmbench/engine/crop-completion.ts:995` and `src/farmbench/tools/registry-work-order-activation.ts:647`; NEW-3). Default (no-header) root harvest activates via the specialist/covering-implement fallback (`registry-work-order-activation.ts#harvestImplementCoversCrop`, `#rootHarvestBinding`; RC4). Harvest yield is computed from potential and the season quality index (CHANGELOG).

**Broken/missing.** None in this stage.

## Fix

None required.

## Verdict

Harvest produces graded, quality-derived root lots with real damage effects and no activation dead end.
