# Stage 7 — Profit: is the regime baseline consequential over a fixed-seed year?

Purpose: decide whether the multi-year baseline changes outcomes or is cosmetic. **Verdict: consequential through live weather and planning; dead APIs and a stale tool description degrade the agent's ability to exploit it.**

## Design intent

`lat.md/scoring` and `lat.md/weather#Climate regimes`:37-41; `lat.md/cli-and-operations.md#Replay and reporting`:25.

## Source verification

- `weather.ts:1526-1535` applies regime precipitation/temperature shifts through `weatherForRunDay`, the path used by live settlement and herd observation (`observe-views.ts:2413-2421`) `[source-verified]`.
- `agronomy.ts:883-890` forwards the season shift to planning GDD `[source-verified]`.
- The regime is persisted with bounded history (`weather.ts:1011-1055`) so a fixed seed replays a coherent baseline `[source-verified]`.
- Countervailing gaps: `weatherYear` (H1), dead `climateRegimeSequence` (H2), `advanceStandDay` shift drop (M6) `[source-verified]`.

## What works

The baseline genuinely changes daily weather and planning, so a fixed-seed year is not regime-neutral. Catalog-backed definitions make the outlook auditable.

## What is broken or missing for an AI agent

- **H1/H2/M6:** the agent's planning tools and the dead helper APIs can disagree with the live weather/stand path, so a correct regime read does not guarantee a correct yield outcome `[source-verified]`.

## How to fix

Unify the regime weather API, wire the sequence helper, and forward the season shift end-to-end. See `findings-and-fixes.md` H1, H2, M6.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence; no profit magnitude was measured by execution.
