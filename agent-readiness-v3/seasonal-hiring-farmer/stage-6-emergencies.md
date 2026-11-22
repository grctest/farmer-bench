# Stage 6 — Emergencies (after-hours cover, urgency premium, reserve)

## Intended behavior

When the owner is unavailable, an on-call reserve plus a funded overtime bond should cover night calvings, burst pipes and cooler failures within the tick; otherwise stock, product or cash is lost. Urgent short-notice hiring should cost a premium. Intent is in `lat.md/machinery-labor.md#Hiring, morale, and comp` (`setLabourReserve`, `resolveNightEmergency`) and `lat.md/finance.md#Ledger` for settlement.

## What works now

- `set_labour_reserve` validates on-call head (0–10) and bond, checks cash, and writes `labourReserve` with draw stamps (`src/farmbench/tools/registry/labor.ts:1001-1055`, primitive at `src/farmbench/engine/labour-management.ts:174-196`).
- `resolve_night_emergency` is fully functional, not notice-only. Covered: `resolveNightEmergency` charges overtime at 1.5x the wage against the bond, posts a `labor`/`cash` ledger line, reduces `bondCents` and emits a `NIGHT_EMERGENCY_COVERED` notice (`src/farmbench/tools/registry/labor.ts:1067-1110,1120-1166`; primitive at `src/farmbench/engine/labour-management.ts:243-295`). Uncovered: it actually removes livestock head for `night_calving`, zeroes dairy `productUnits` for `cooler_failure`, or posts a repair bill for `burst_pipe` (`:1168-1244+`). Probe: with `onCallHead: 1`, `bondCents: 100000`, a `burst_pipe` returned `covered: true`, `costCents: 12000`, `bondAfterCents: 88000`.
- The urgency premium is real: `hire_worker` adds `URGENCY_HIRE_PREMIUM_CENTS` (5000c) when the owner is unavailable (`src/farmbench/tools/registry/labor.ts:58-59,252-262`), and `rest_until_fit`/`crewStrategyHint` guide the owner-injury branch (`src/farmbench/engine/labour-management.ts:128-140`).

## What is broken or missing now

- **SH-8 (Info): emergencies are a self-inflicted drill, not a nightly hazard.** `resolveNightEmergency` has no caller in any Night system; `NIGHT_EMERGENCY_KINDS` is referenced only by the tool (`src/farmbench/engine/labour-management.ts:155-162`, `src/farmbench/tools/registry/labor.ts:22-25,1061-1244+`). No tick pass generates a calving/pipe/cooler event, so an agent that never calls `resolve_night_emergency` never sees a loss and the reserve bond is never drawn by the world. "Covering after-hours emergencies" is therefore an opt-in scenario tool rather than an emergent peak-season risk. This is a design/scope caveat rather than a broken handler.

## Exact fixes

- SH-8: if these hazards are meant to be part of the season, add a seeded Night pass that rolls a `NightEmergencyKind` from the `labor`/weather stream and calls `resolveNightEmergency` against `state.labourReserve` with state-derived loss inputs, emitting the same notices and ledger lines; otherwise document in `lat.md/machinery-labor.md#Hiring, morale, and comp` that the reserve/emergency tools are manual-only and do not fire automatically. Either way, add a fixed-seed test showing a bond draw or uncovered loss over a full run.
