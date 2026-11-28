# Stage 5 — Rotation: are frozen paddocks actually rested?

Purpose: verify `checkRotation`/`paddockWaterShare` block moves onto locked water. **Verdict: the engine gate exists, but tool defaults defeat it.**

## Design intent

`lat.md/community-welfare.md#Housing and pasture`:59; `lat.md/land-water.md#Water operations`:87.

## Source verification

- `checkRotation` (`grazing.ts:361-398`) uses `tMinC` and `waterHeated` to decide whether paddock water is available `[source-verified]`.
- `tools/registry/housing.ts:476-478,555,595` default `tMinC` to `10`, so an omitted argument yields `waterFreezeFraction(10) = 0` and the move is admitted (H1) `[source-verified]`.
- `paddockWaterShare` is registered and read-side paddock status repeats the `10` default (`:535,566`) `[source-verified]`.

## What works

When the caller supplies a real tMinC, frozen paddocks are excluded from rotation and stock are directed to watered ground.

## What is broken or missing for an AI agent

- **H1:** the common case (omitted `tMinC`) silently assumes a 10 °C day, so the agent can rotate onto frozen water at any season `[source-verified]`.

## How to fix

Thread regime-aware `tMinC` from the tool context and report the source. See `findings-and-fixes.md` H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
