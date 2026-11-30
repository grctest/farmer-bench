# Stage 4 — Grade gate

Purpose: check the gate is called, not merely published. **Verdict: working**

## Design intent

`lat.md/marketing-channels.md#Elevator and freight`. [committed-artifact]

## Source verification

- `drying.ts:803-831` shared gate; `:689` threshold 50.
- Live callers: `markets.ts:742,853`, `registry/market-channels.ts:129`, `registry/logistics.ts:1611`, `registry/markets-tool-sell-spot.ts:518`.

## Runtime probe

- Oats 18%/25 C/40 h -> `sample`; forged grade label is ignored. [runtime-probed]

## What works

Every outlet consults the same function and threshold.

## What is broken or missing for an AI agent

Spot cash uses a different suspect flag (H1).

## How to fix

Use the gate result for pricing (H1).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: effectiveGradeForLot (:805) forces sample grade ignoring caller label.
