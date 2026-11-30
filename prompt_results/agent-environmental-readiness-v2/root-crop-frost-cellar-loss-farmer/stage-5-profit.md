# Stage 5 — Profit

Purpose: check the lower grade reaches cash once. **Verdict: working mechanics, no lens L2**

## Design intent

`lat.md/crops.md#Yield and harvest` and `lat.md/marketing-channels.md`. [committed-artifact]

## Source verification

- `market-system.ts:455-469` uses persisted grade/storageLossPct at settlement.
- No lens registered for this prompt.

## Runtime probe

- `regradedRootGrade('US No. 1',0.25)='sample'`; sample dockage is applied through the shared grade table. [runtime-probed]

## What works

A frost-hit lot cannot recover its original grade at any outlet by relabeling.

## What is broken or missing for an AI agent

No paired protected/exposed season evidence (L2).

## How to fix

Add the paired lens (L2).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Regraded lot settles through outlets; no paired lens (Low) remains open.
