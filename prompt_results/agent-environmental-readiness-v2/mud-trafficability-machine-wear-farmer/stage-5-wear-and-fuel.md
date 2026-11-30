# Stage 5 — Wear and fuel (trafficability farmer)

Verdict: **Real effects, external uplift** (`F-04`).

## What works

- **[S]** `machinery.ts#applyMachineWear:232` mutates condition with a weather multiplier from `#weatherWearMultiplier:152-175`; `weatherWearMultiplier` gives muddy 2.5, frozen 1.6 and forced-muddy 3.75 — **[R]** confirmed by probe.
- **[S]** `terrainFuelUplift:178` returns muddy 0.15 / frozen 0.05 — **[R]** confirmed — and `machinery-system.ts:333` applies it to fuel burn with real resale/ledger effects.

## What is broken / missing for an AI agent

- **[S]** `machineFuelBurnL:1280-1304` has no weather term; every caller must remember to add `terrainFuelUplift` externally, and work-order results do not publish the applied uplift (`F-04`).

## Fix

Fold the weather term into a single fuel wrapper and publish `appliedFuelUplift`/`appliedWearMultiplier` per work order.

## Evidence

[S] `src/farmbench/engine/machinery.ts:1280-1304,178,232,136-175`, `src/farmbench/engine/machinery-system.ts:333`. [R] Node TS-strip probes of `weatherWearMultiplier` and `terrainFuelUplift`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Real but external uplift (`F-04`)** against current source: stage 'Wear and fuel'. Governing symbols re-verified in `src/`: `workWindowOperationForOrder`, `COLD_WEAR_MULTIPLIER`, `coverFractionForField`. Leading caveat: [High] `createWorkOrder` still maps only spray/harvest and the scheduler gates on the cached boolean.
