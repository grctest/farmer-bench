# 3. Phase capacity — per-phase limit enforced

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Capacity` — `phaseCapacity` multiplies window hours by crew/machine/truck counts; field hours are the phase window's daylight overlap.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` derives per-phase availability; `src/farmbench/engine/scheduler/index.ts:620-700` computes resources, crew-after-reserve and dispatch from one snapshot so capacity reporting and the gate agree.
- **source-verified** — `overheadReserveHoursForState` holds back a positive minimum reserve; `crewSlotsAfterReserves:468-476` is the live crew-slot conversion.

## What works

The documented phase limit is computed and applied through one per-tick snapshot, not recomputed independently by the agent view.

## What is broken / missing

No phase-capacity defect. `schedulableCrewSlots` (483) is a published conversion helper with no live caller (CB-02).

## Fix

Remove `schedulableCrewSlots` or route legacy callers through it; update the doc to name `crewSlotsAfterReserves` as the live authority (see findings).
