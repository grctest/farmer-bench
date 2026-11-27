# Stage 3 — Weight-class advice

The advice helper must return a genuine per-class signal that can be bound to a real animal herd and acted on.

## What works

- `[src/farmbench/engine/market-rhythm.ts#weightClassAdvice]` (`market-rhythm.ts:154-167`) compares `weightKg` against `WEIGHT_CLASSES` kg bands for cattle/hog (`:34-38`) and returns `light→wait`, `target→sell`, `heavy→sell` with `targetKg`. The `manage_markets action=weight` route normalizes species aliases and echoes the assessment (`tools/registry/market-rhythm.ts:63-96`); `tests/unit/engine/market-rhythm.test.ts:86-90` covers a live signal.

## What is broken or missing for an AI agent

- `WeightClassAssessment.advice` declares `'wait'|'sell'|'finish'` (`market-rhythm.ts:40-45`) but the **`finish` branch is dead** — no weight returns it. The agent cannot ask "should I finish this herd?". `[[lat.md/events-markets#Market report rhythm]]`
- The tool takes a caller `weightKg` with no `herdId`, so advice is not bound to real livestock state; kg bands are constants with no marginal-gain economics (feed cost, price, slot capacity).
- `send_to_processing` computes payout directly from `herd.avgWeightKg` and catalog prices (`tools/registry/markets.ts:1026-1048`) and never calls the advice helper; no livestock sale path consumes it.

## How to fix

- Implement the `finish` branch with feed/gain economics, add `herdId` and derive weight from `state.livestock`, return `enablingTool:'send_to_processing'` and surface `weightClass`/`advice` in the processing-sale result; add a test covering all three advice values.

## Evidence

- `market-rhythm.ts:34-45,154-167`; `tools/registry/market-rhythm.ts:63-96`; `tests/unit/engine/market-rhythm.test.ts:86-90`; `tools/registry/markets.ts:1026-1048`.
- Probe unrun (EIO); dead branch and missing caller verified by source.
