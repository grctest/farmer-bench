# Stage 2 — Accumulation

Real graze days raise a persisted parasite load through a live, validated helper; **source-verified**.

## Trace

- `src/farmbench/engine/grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY = 0.05` (`:90`).
- `src/farmbench/engine/grazing.ts#grazePaddock` (`:221-284`) computes `parasiteLoad: Math.min(1, paddock.parasiteLoad + PARASITE_GAIN_PER_GRAZE_DAY * demand.days)` at `:275-278`, so the gain is driven by actual graze days (`demand.days`), not a caller flag.
- Demand is validated (`head`, `auPerHead`, `dailyForageKgPerAu`, positive integer `days`) at `:227-238`; overgraze degrades the forage ceiling at `:264-267`.
- Live callers: `src/farmbench/tools/registry/housing.ts:506` (`graze_paddock`), `:624`, and `src/farmbench/engine/intercropping.ts:223,333,384` (cover-crop grazing records).

## Verdict

**Works.** Accumulation is real state mutation with a bounded ceiling, reachable through public tools. The gap is downstream consumption, not accumulation.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: PARASITE_GAIN_PER_GRAZE_DAY (:90) raises persisted load from real graze days.
