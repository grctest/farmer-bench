# Stage 1 — Orientation

The paddock readout exposes parasite load plus graze/rest days **before** allocation, so the agent can see the state; evidence is **source-verified** by direct reads.

## Trace

- Paddock state: `src/farmbench/engine/grazing.ts#PaddockState` (`:54` `parasiteLoad`, validated `:193-200` as finite 0..1). `restDays` is a non-negative integer (`:202-204`).
- Read tools: `src/farmbench/tools/registry/housing.ts:60-72` maps `parasiteLoad: paddock.parasiteLoad ?? 0`, `restDays`, `residualCm`, `fenceOk`, `waterHeated` into the paddock row; the same mapping appears for graze results at `:506`, `:531` and `:624`. The `get_herd_guide` bulletin (`housing.ts:738-748`) is read-only, phase `*` and provider-visible.
- Housing-shaped paddocks carry an optional `parasiteLoad` (`src/farmbench/engine/housing.ts:113`, validated `:372-377`).

## Verdict

**Works.** The agent can read load, days grazed/rested and fence/water prerequisites before choosing a paddock. What is *not* disclosed is the health consequence of the load (see stage 4) — the number is visible but economically inert.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: paddock load, graze/rest days and validation are exposed in readouts.
