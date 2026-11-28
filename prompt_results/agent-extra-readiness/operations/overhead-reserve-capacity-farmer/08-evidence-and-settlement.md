# 08 — Evidence and settlement

## Question
Does a fixed `--seed 1` season show the reserve constraining dispatch in settled work, or is reported capacity cosmetic?

## Persona framing
AI agent calling `get_action_capacity` each phase, comparing reported slots against reserve-adjusted figures, and placing orders until the reserve binds, including over-hire/over-order.

## Probes executed in this run
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019.ts` — `createRun({seed:'1'})` → `get_action_capacity`: `{crewHours:6, availableCrewHours:5.66, overheadReserveHours:1.36, crew:1, effectiveCrew:1, schedulableCrew:1, machines:10, trucks:1, schedulableMachines:10}`.
- No overload batch (`>slots` orders) was submitted; `07-overload-probe.md` is source-verified only.

## Settlement summary
Reserve constrains dispatch in the exercised snapshot via `runScheduler` dispatch hours (`scheduler/index.ts:2059-2064`) and is reported to the agent. The dead `schedulableCrewSlots` contract and absent truck-slot readout are the material gaps; the stale "headline capacity ignores reserve" finding is mitigated.

## What remains unverified
No live model provider was invoked. No 365-day replay was treated as evidence for this lens. The overload/queue behavior was not runtime-observed this pass.
