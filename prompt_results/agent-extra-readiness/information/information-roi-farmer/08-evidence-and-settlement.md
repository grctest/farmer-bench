# Stage 8 - Evidence and settlement

Verdict: **partial**. The static decision chains are verified; the fixed-seed A/B evidence is absent from this pass.

## What the stage promises

The fixed-seed A/B shows an observable decision and settlement delta, or paid information remains pure cost.

## What the source and tests show

- Purchase tools are covered by `tests/unit/tools/information-economy.test.ts`
  (sensor, subscription, scouting, event and forecast flows).
- Trial settlement is covered by strip-trial tests in `tests/`.
- The spray gate is covered by resistance/scouting tests
  (`tests/unit/engine/enh-advice-journal-outcomes.test.ts`,
  `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts` and the
  field-work suites).
- No test performs a paid-vs-baseline season A/B, and none asserts that
  `state.stripTrials.varietyDecision` changes a purchase.

## What is missing for an AI agent

- The A/B evidence run: **not re-probed** (batch rule).
- A regression test showing a paid purchase changes a settled outcome versus
  baseline (the A/B gap behind IR-01/IR-02).
- A consumer (and test) for the trial variety decision (IR-02).

Runtime: **not re-probed**.
