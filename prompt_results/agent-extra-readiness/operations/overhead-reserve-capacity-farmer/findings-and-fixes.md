# Findings and fixes

Severity-ranked. Every row cites a current-source `path:symbol` pair with its live-caller chain, or a `--seed 1` probe executed this run.

| Severity | Finding | Evidence (label) | Exact fix |
|---|---|---|---|
| High | `schedulableCrewSlots` has no live caller and no truck/machine parameter | `capacity.ts#schedulableCrewSlots:483-496`; only re-exports `public/engine.ts:806`, `public/engine-operations.ts:142`; live path `crewSlotsAfterReserves` at `scheduler/index.ts:693` (source-verified) | Wire with slot params or remove and update `scheduler.md:35` |
| Medium | No bound/schedulable truck-slot fields in `get_action_capacity` readout | `registry/scheduler.ts:266-272` exposes `machines`/`trucks`/`boundMachines`/`schedulableMachines` only; dispatch gate `scheduler/index.ts:1357-1358,1414-1416` (source-verified + runtime-probed field list) | Expose `boundTrucks` + `schedulableTrucks` beside the existing fields |
| Low | One-slot floor after reserve not surfaced to the agent | `capacity.ts#crewSlotsAfterReserves:468-476` (source-verified) | Document in the `get_action_capacity` tool description |
| Low | Overload/queue behavior not runtime-probed this pass | `07-overload-probe.md` source-only (source-verified) | Add a `--seed 1` over-order probe asserting `queued` growth and bound caps |

## Now fixed / resolved vs. the prior audit
- **Headline `crewHours` ignores reserve / agent cannot see binding limit** — mitigated: `get_action_capacity` now emits `overheadReserveHours`, `overheadReserveHoursPerDay`, `availableCrewHours`, `schedulableCrew` (runtime-probed: 1.36 / 1.36 / 5.66 / 1). The stale Medium finding is reduced to a Low naming/documentation issue.
- **Reserve deducted per phase** — confirmed live: `scheduler/index.ts:2059-2064` uses `resolveOverheadReserveHours` + `reservePhaseShareHours`, and the tool reads the same figure.
- **`DEFAULT_CAPACITY_RESOURCES` overridden by live state** — confirmed runtime-probed (crew 1, machines 10 vs baseline 2/1).

## Evidence conventions
- **source-verified** = current `src/`/`lat.md/` read this run with a live-caller chain.
- **runtime-probed** = `--seed 1` probe executed this run (see `08-evidence-and-settlement.md`).
- **committed-artifact** = committed docs/constants read this run.
