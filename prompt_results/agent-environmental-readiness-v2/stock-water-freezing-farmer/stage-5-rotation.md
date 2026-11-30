# Stage 5 — Rotation

Purpose: check frozen paddocks are actually rested. **Verdict: broken at the tool boundary**

## Design intent

`lat.md/land-water.md#Water operations`:87; `lat.md/livestock-systems.md#Housing and grazing`:47.

## Source verification

- `housing.ts:476-480` defaults `tMinC` to `10` when omitted `[source-verified]`.
- `grazing.ts:361-398` `checkRotation` freezes gate on `tMinC` `[source-verified]`.

## Runtime probe

- `checkRotation(tMinC=10)` does not raise a freeze block; `checkRotation(tMinC=-15)` returns `WATER_FROZEN` `[runtime-probed]`.

## What works

The underlying gate is live when given the real temperature.

## What is broken or missing for an AI agent

Default warm temperature silently disables the gate for native callers.

## How to fix

See H1.

## Evidence

`[source-verified]` + `[runtime-probed]`.

## Renewal (current source)

Stage remains broken at the tool boundary: `housing.ts:492-496,571,611` still defaults `tMinC` to 10, so `checkRotation`'s live freeze gate (`grazing.ts:361-398`) never fires for native callers (F1).
