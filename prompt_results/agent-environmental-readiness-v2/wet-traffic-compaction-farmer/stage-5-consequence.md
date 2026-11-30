# Stage 5 — Consequence

Purpose: check the same value is read at settlement and cash moves. **Verdict: working mechanics, missing lens L2**

## Design intent

`lat.md/crops.md#Yield and harvest` and `lat.md/spatial-internals.md`. [committed-artifact]

## Source verification

- `crop-completion-harvest.ts:619-652` calls `soilGradingQualityFactor` with persisted compaction/deepCompaction/rootingDepthCm and dynamic WFPS.
- `soil-grading.ts:437-462` combines class ceiling, `compactionYieldFactor`, stone dockage and stale lime.

## Runtime probe

- `compactionYieldFactor(1)` = 0.75; a fully smeared field loses at most 25% via this seam. [runtime-probed]

## What works

Yield and cash are reduced by the same persisted value the agent sees; cell infiltration modifiers are consulted in the spatial path.

## What is broken or missing for an AI agent

No paired wet-traffic/well-managed lens (L2).

## How to fix

Add the paired lens (L2).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: compactionYieldFactor (:125/:458) uses the persisted value; no paired lens (Low) remains open.
