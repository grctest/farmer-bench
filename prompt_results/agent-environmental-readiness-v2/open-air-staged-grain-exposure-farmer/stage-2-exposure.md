# Stage 2 — Exposure

**Verdict: Broken — the published uncovered/vermin multipliers never reach the shrink ledger.**

## Design intent

`lat.md/crops.md#Yield and harvest` and `lat.md/finance.md#Night settlement` imply staged exposure should be priced from persisted stage state, not described.

## What works

- [source-verified] `openAirExposureLossBu` accepts `coverMultiplier` and `verminMultiplier` and multiplies them into the loss (`drying.ts:232-267`); the constants are published: `OPEN_AIR_UNCOVERED_MULTIPLIER = 1.5`, `OPEN_AIR_VERMIN_MULTIPLIER = 1.4` (`:190,192`).
- [runtime-probed] 10,000 bu at 0.001/day for one day → **10 bu** with defaults, **21 bu** with (1.5, 1.4).

## What is broken or missing for the agent

- [source-verified] The Night ledger calls `openAirExposureLossBu(quantity, 1, 0.001, prepMultiplier)` with only four arguments (`drying.ts:321-330`), leaving both multipliers at their default `1`. A repository-wide search finds no other caller passing the constants (G-01).
- [source-verified] The stage state needed to choose cover/vermin multipliers does not exist (G-02), so there is no path by which an uncovered lot could be priced differently.

## How to fix

- Thread `stagedCover` into `GrainNightShrinkInput` and pass `coverMultiplier`/`verminMultiplier` at `drying.ts:323-328`; expose the resulting loss in the night settlement data (G-01/G-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: openAirExposureLossBu (:232) computes multipliers with no persisted cover state (High).
