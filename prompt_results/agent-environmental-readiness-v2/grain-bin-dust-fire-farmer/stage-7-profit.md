# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward cooling and drying and punish hot bins?

## Design intent

`lat.md/validity.md` defines priced counterfactual evidence; `lat.md/environmental-systems.md` defines the bin-safety edge.

## What works (source-verified + committed-artifact)

- `runner/lifecycle-drivers-environmental.ts:975-981` registers a `lotLens('grain-bin-dust-fire-farmer', 'grain lot value', {valueCents:120_000, grade:'US No. 1'}, {valueCents:30_000, grade:'smoke_damaged'}, ['safe-bin','dust-fire'])`, so the published evidence does price a safe-vs-smoke-damaged lot-value delta.

## What is broken / missing for an AI agent

- The lens sets grades directly rather than driving them through hot-bin weather, drying and a real Night fire. Because no spontaneous dust-fire event exists (finding 1), the 'dust-fire' arm is a constructed end state, not an emergent consequence of an unmanaged hot bin over a season.

## How to fix

Keep the lot-value lens, but add a scripted lane that holds a wet lot in hot humid weather and shows the Night fire/dock path, so the careful/control difference is earned rather than injected.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Risk mechanics are consequential only on entry; with no Night event the profit edge is partially advisory (Medium).
