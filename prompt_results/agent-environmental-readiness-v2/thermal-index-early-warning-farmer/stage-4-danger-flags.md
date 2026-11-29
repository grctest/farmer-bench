# Stage 4 — Danger flags

Purpose: check threshold crossings and when warnings fire. **Verdict: mostly works**

## Design intent

`lat.md/information-programs.md#Advice and rumours`:9.

## Source verification

- `observe-views.ts:1892,1896` publishes flags `[source-verified]`.
- `foundation.ts:443,447` recomputes them `[source-verified]`.

## What works

Threshold crossings produce boolean flags in both projections.

## What is broken or missing for an AI agent

No next-step tool named on the index rows; duplicated derivations.

## How to fix

See F1 and F2.

## Evidence

All `[source-verified]`.
