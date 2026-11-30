# Stage 5 — Wear (cold-start farmer)

Verdict: **Live but miscalibrated** (`F-04`).

## What works

- **[S]** `machinery.ts#applyMachineWear:232` mutates condition from hours and multiplier; weather context is folded in via `#weatherWearMultiplier:152-175` (mud 2.5, frozen 1.6, forced work ×1.5) and fuel via `#terrainFuelUplift:178`.
- **[R]** `weatherWearMultiplier({waterFraction:0.9,temperatureC:12}) === 2.5`, frozen `=== 1.6`, forced-muddy `=== 3.75`; `terrainFuelUplift` returns 0.15 muddy / 0.05 frozen.

## What is broken / missing for an AI agent

- **[S]** `F-04`: `COLD_WEAR_MULTIPLIER = 2` (`machinery.ts:140`) is applied as `wearFactor = freezing ? 2 : 0.5` (`machinery-system.ts:387`) — 4× the mild-day wear, not "doubled". The agent sees `coldStartRiskPct` but not the applied wear multiplier.

## Fix

Publish `appliedWearMultiplier` per machine and make the freezing decision inside `applyMachineWear` so one authority defines the factor.

## Evidence

[S] `src/farmbench/engine/machinery.ts:140,152-175,232,178`, `src/farmbench/engine/machinery-system.ts:387-421`. [R] Node TS-strip probes of `weatherWearMultiplier`/`terrainFuelUplift`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **4× switch (`F-04`)** against current source: stage 'Wear'. Governing symbols re-verified in `src/`: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Leading caveat: [High] the profit lens is a 1-day condition proxy and cold risk still excludes machines without a fuel tank.
