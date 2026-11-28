# Stage 4 — Heated troughs: does `installTroughHeater` mutate water state?

Purpose: verify heater actions really protect water. **Verdict: yes, but two writers can disagree.**

## Design intent

`lat.md/land-water.md#Water operations`:87; `lat.md/tool-domains.md#Registry groups`:9.

## Source verification

- `installTroughHeater` (`water-operations.ts:397-429`) charges cost and appends to `extendedSystems.waterOps.heatedTroughs` `[source-verified]`.
- The tool wrapper (`tools/registry/water-operations.ts:100-125`) additionally writes `herd.waterQuality.heated` and `frozenFraction: 0` (M3) `[source-verified]`.
- Reads use `waterQuality.heated` (`foundation.ts:439`, `observe-views.ts:2144-2146`); tick uses both (`livestock-tick.ts:886`) `[source-verified]`.

## What works

Installing a heater genuinely prevents freezing in settlement and is visible in reads after the tool call.

## What is broken or missing for an AI agent

- **M3:** any path that writes `heatedTroughs` without the wrapper (or vice versa) makes the read disagree with settlement `[source-verified]`.

## How to fix

Make the engine helper the single writer of both fields; derive a shared `effectiveWaterHeated`. See `findings-and-fixes.md` M3.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
