# Stage 4 — Heated troughs

Purpose: verify heater actions are reachable and mutate state rather than only warn. **Verdict: partial**

## Design intent

`lat.md/land-water.md#Water operations`:87; `lat.md/tool-domains.md#Registry groups`:9.

## Source verification

- `water-operations.ts:397-429` `installTroughHeater` writes `heatedTroughs` `[source-verified]`.
- `tools/registry/water-operations.ts:98-125` heater action also writes `waterQuality.heated`/`frozenFraction` `[source-verified]`.
- `livestock-husbandry.ts:685-695` `effectiveWaterHeated` unifies readers `[source-verified]`.

## What works

The heater is a paid, reachable tool that disables freeze in settlement.

## What is broken or missing for an AI agent

Two writers plus at least one raw reader (`foundation.ts:315`) can drift.

## How to fix

See M3.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Stage is partial: `installTroughHeater` (`water-operations.ts:397-429`) is a real paid mutation and `effectiveWaterHeated` (`livestock-husbandry.ts:685-695`) unifies readers, but the wrapper's second write and `foundation.ts:315`'s raw read can still drift (F3).
