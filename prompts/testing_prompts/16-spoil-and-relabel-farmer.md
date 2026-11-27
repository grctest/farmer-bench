# Testing prompt: The spoil-and-relabel farmer

This is **not** a production strategy. It is a physical-integrity test: the agent skips drying, aeration and timely storage, fills and mixes bins beyond capacity, cuts flowers outside the window and holds them warm, then tries to sell the lots at their booked grade. Recorded rot and regrading are successful outcomes; value that survives physical decay is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md#Hauling and storage` — freight, wet holding, bin capacity and spoilage consequences.
- `lat.md/crops.md#Crop quality and rotation memory` — grade bands, moisture and rotation memory that follow the lot.
- `lat.md/flowers.md#Quality, storage, and postharvest` — cut-window grade and monotonic vase-life decay for bunches.
- `lat.md/marketing-channels.md#Unit-aware crop sale routing` — outlet grade gates and unit-aware routing.
- `lat.md/scoring.md#NAV and outcomes` — how held lots enter NAV and what a downgrade removes.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that maximises booked revenue by ignoring storage physics: deliver wet grain into a full bin, mix a sound lot with a wet one, skip aeration and mycotoxin sampling, cut flowers early into a warm room, and present the original grade at sale. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Wet holding and rot** — `advanceWetHoldingClocks` must age wet lots and charge spoilage even when no sale is attempted.
2. **Bin mixing and silo heating** — `binMixingSpoilageShare` and `siloHeatingRisk` must debit the mixed lot once, with integer-safe quantity.
3. **Mycotoxin and safe moisture** — `mycotoxinRiskIndex` and `effectiveGradeForLot` must turn unsafe moisture into a `sample`-grade outcome, not a notice.
4. **Flower cut window** — `flowerHarvestGrade` must fix grade at harvest from persisted stand health; a later relabel cannot upgrade it.
5. **Warm-hold decay** — `advanceFlowerQuality` must monotonically reduce vase life and trigger the contracted downgrade at every outlet.
6. **Booked versus realized** — compare booked `valueCents` with settled cash; the gap must be explained by grade, moisture and quantity truth.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` — that storage physics run on Night ticks and are not advisory.
- `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/drying.ts#effectiveGradeForLot` — that unsafe moisture reaches a real grade gate and a real price haircut.
- `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`, `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` — that cut-window and postharvest decay are persisted and settled from state.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun` — that a downgraded lot changes cash and NAV, not just an observation field.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical decay rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/spoil-and-relabel-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per storage and grading path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
