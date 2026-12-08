# Verification – corn/soybean rotation seam

## Method

Source-first audit. I read the prompt in full, grepped `lat.md` for rotation/carry-over sections, then located every named symbol with `grep` and checked its production callers before grading. No `bun test`, no full check chain, no model provider, no `lat` CLI (not installed), no runtime probe.

## Sources read

- Prompt: `prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md`
- Source: `engine/field-history.ts`, `engine/crop-quality.ts`, `engine/yield.ts`, `engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`, `engine/crop-completion-harvest.ts`, `engine/crop-completion.ts`, `engine/crop-zones.ts`, `engine/agronomy.ts`, `engine/timing-curves.ts`, `tools/registry-work-order-planting.ts`, `engine/state/invariants.ts`, `engine/ledger.ts`, `catalog/data/crops/soybean.json`, `catalog/data/crops/corn.json`
- Docs: `lat.md/crops.md` (rotation memory section)

## Evidence classes used

- **source-verified** – read directly in current source.
- **committed-artifact** – none relied upon.
- **runtime-probed** – none.
- **historical** – prior prompt caveats (CS-01/CS-02/CS-03), treated as dated.

## Unverified claims

- That corn→soy→corn is economically positive and durable across two full cycles.
- Whether growth-time fixation and the harvest residue credit double-count soybean N (SEAM-01).
- Exact multi-season soil N trajectory.

## Probes not performed

- No `bun test`, no check chain, no model provider, no public-dispatcher probe, no `lat` CLI, no `lat check`.

## Prior items checked

- **CS-01** (continuous-corn penalty has no live harvest caller) – **resolved in current source**: `crop-completion-harvest.ts:603-608` passes rotation context to `harvestedYield` (`yield.ts:75-90`).
- **CS-02** (no absolute legume bonus) – still a design gap: the bonus is a relative interval/consecutive penalty and a +2% predecessor credit, not an absolute soybean establishment bonus.
- **CS-03** (dedupe helper has no external caller) – `withFieldHistoryOncePerCropYear` has live callers at `crop-completion.ts:1562` and `crop-operations.ts:1438`; the once-per-year guard `hasHistoryRecordForCropYear` is used at `crop-completion-harvest.ts:159`. The "no external caller" caveat is stale for these helpers, though `plantingRotationQuality` remains dead (SEAM-02).
- "`withFieldHistory` bounds history to four rows" – confirmed (`field-history.ts:23-40`).
- "`FINAL_PLANTING_DAYS` merges canonical RMA profiles" – confirmed (`timing-curves.ts:940-980`).

## Enhancement pass

Re-verification against the current tree on 2026-12-08. No runtime probe was authorised or performed.

- **What was re-verified:** all three findings. SEAM-01: `settleCropNutrientsAtHarvest` still special-cases only `alfalfa` for fixation (`crop-nutrients.ts:346-347`), while the soybean residue credit is still applied separately (`crop-completion-harvest.ts:621-640`). SEAM-02: `plantingRotationQuality`/`withPlantingHistoryQuality` still have no caller outside `field-history.ts` (`:644`, `:669`). SEAM-03: `harvestedYield` still prices continuous corn when rotation context is supplied (`yield.ts:62-86`) and harvest still supplies it (`crop-completion-harvest.ts:603-608`), so the prompt caveat is indeed stale.
- **What could not be re-verified:** whether growth-time fixation and the residue credit double-count soybean N (still needs a fixed-seed multi-season run or an invariant test); all runtime and economic outcomes.
- **Queries used:** `grep plantingRotationQuality|withPlantingHistoryQuality`, direct reads of `crop-nutrients.ts:330-413`, `crop-completion-harvest.ts:595-649` and `yield.ts:45-94`.
- **Evidence classes:** source-verified for every disposition; none runtime-probed.
