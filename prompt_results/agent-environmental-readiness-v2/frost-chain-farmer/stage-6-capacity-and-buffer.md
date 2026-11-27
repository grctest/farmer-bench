# Stage 6 — Capacity and buffer

**Verdict: The structural buffer is real, bounded and effective; protection capacity is not bounded at all.** A protected structure adds a published °C buffer and reduces kill, but any number of arms can be bought at once given cash.

## Design intent

`lat.md/crops#Greenhouse climate and IPM` and `lat.md/land-water#Irrigation hazards and frost` describe protected structures and a bounded protection pass; the persona works within protection capacity.

## Traced caller chain

`protected-cultivation.ts#frostBufferC:92-96` → `agronomy.ts:1344-1351` (buffer in `frostKillGate`) and `registry-work-order-planting.ts:1174-1178` (buffer in planting gate); `FROST_GUARD_BUFFER_C` (`water-operations.ts`) → `agronomy.ts:1349`; `protectedYieldFactor` (`protected-cultivation.ts:126-131`) → `agronomy.ts:1274`.

## What works (source-verified)

- `FROST_BUFFER_C` is published: greenhouse 4 °C, high tunnel 2.5, nursery 1.5, cold frame 1 (`protected-cultivation.ts:83-89`); the buffer is capped by the structure kind and is read by both kill and planting gates.
- `frostProtectionOutcome` survival is capped at 0.85 and costs a fixed 18,000¢ (`water-rights.ts:1007-1020`); `advanceWaterOpsNight` never overwrites a stronger guard (`water-operations.ts:333-343`).
- `protectedYieldFactor` (1.06–1.35) also reaches settlement (`agronomy.ts:1274`), so cover has a second, real benefit.

## What is broken / missing for an AI agent (source-verified)

- A full `src/**` search finds no `MAX_FROST_ARMS` or per-night arm cap; `armFrostProtection` refuses only `ALREADY_CONTAINED` for the same field/target day and `INSUFFICIENT_FUNDS` (`water-operations.ts:282-294`). An agent with cash can guard every field every night, so "capacity" is purely financial, not physical.
- The armed guard buffer `FROST_GUARD_BUFFER_C` is a single constant added on the night after arming (`agronomy.ts:1349-1350`); it is not scaled by the purchased survival factor, so a 0.5 and a 0.85 outcome can grant the same temperature buffer while survival is tracked separately.
- `[runtime-probed]` With no frost event on seed `"1"`, neither buffer is stress-tested in the example year.

## How to fix

Add a published `MAX_FROST_ARMS_PER_NIGHT` (or fuel/crew capacity) bounded by state and surfaced in `FieldObservation`, and cap the guard buffer by `frostGuardSurvivalFactor`. Add a band test that the cap refuses an extra arm with `CAPACITY_EXCEEDED`.
