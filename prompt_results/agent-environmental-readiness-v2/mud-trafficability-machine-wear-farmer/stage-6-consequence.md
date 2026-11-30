# Stage 6 — Consequence (trafficability farmer)

Verdict: **Works** — forced work causes real wear, fuel spend and breakdown risk.

## What works

- **[S]** Muddy/frozen multipliers reach `applyMachineWear` (`machinery.ts:152-175,232`), and the forced-work uplift is applied when `trafficOverride` is set (`machinery-system.ts:303-315`); condition loss writes resale basis canonically.
- **[S]** Paused orders resume when the field becomes trafficable (`scheduler/index.ts:749-849`), with an enabling tool on the pause, so patience has a real scheduling outcome.
- **[S]** `lat.md/machinery-labor.md#Machinery wear` documents the breakdown/repair consequences of low condition.

## What is broken / missing for an AI agent

- **[S]** The consequence chain is sound; its weak links are upstream truth (`F-02`), the spray window gap (`F-03`) and the unpriced override (`F-05`).

## Fix

No new consequence mechanics needed; fix the upstream gates.

## Evidence

[S] `src/farmbench/engine/machinery.ts:152-175,232`, `src/farmbench/engine/machinery-system.ts:303-315`, `src/farmbench/engine/scheduler/index.ts:749-849`, `lat.md/machinery-labor.md#Machinery wear`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Consequence'. Governing symbols re-verified in `src/`: `workWindowOperationForOrder`, `COLD_WEAR_MULTIPLIER`, `coverFractionForField`. Leading caveat: [High] `createWorkOrder` still maps only spray/harvest and the scheduler gates on the cached boolean.
