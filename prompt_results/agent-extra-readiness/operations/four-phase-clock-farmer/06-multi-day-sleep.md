# 6. Multi-day sleep — every intervening commit survives

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/runner/phase-controller.ts:53-70` — `parseSleepRequest` accepts a safe integer 2..30.
- `src/farmbench/runner/phase-advance.ts:298-348` — phase-by-phase loop through `advanceInteractivePhase`; guard at 5 transitions/requested day.
- `src/farmbench/runner/dispatcher.ts:1521-1544` — `clampSleepToHorizon` then `advanceSleepDays`.

## What works

- Sleep is not a jump: each phase commits via the normal cascade; reflection windows are suppressed and counted.

## What is broken or missing for an AI agent

- The suspected skip is stale (FC-03).

## Fix

- Correct the premise and add a regression test for commit counts.

