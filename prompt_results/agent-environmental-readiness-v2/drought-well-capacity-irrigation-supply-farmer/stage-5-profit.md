# Stage 5 — Profit

Purpose: check yield/cash penalty is real and comparable. **Verdict: working mechanics, missing lens L4**

## Design intent

`lat.md/crops.md#Yield and harvest` (water-limited yield). [committed-artifact]

## Source verification

- `water-rights.ts:1121-1134` appliedMm clamped to right and discounted capacity; `:1243-1260` posts usedMl, energy cost and irrigation event.
- `scoring.ts:757` `computeNav` prices inventory/land; yield factor from `yield.ts` reads the applied water.

## What works

One clamp notice per order and a single energy cash charge; water delivered below demand reduces realized yield.

## What is broken or missing for an AI agent

No paired drought/non-drought lens (L4).

## How to fix

Add the paired lens (L4).

## Evidence

[source-verified].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Yield path via waterStressKyDiagnostics (:166) is live; no paired lens (Low) remains open.
