# Findings and fixes

Severity-ranked. Each row cites a file/symbol pair with its live-caller chain, or a `--seed 1` probe that was actually run.

| Severity | Finding | Evidence (source or probe) | Exact fix |
|---|---|---|---|
| High | `schedulableCrewSlots` has no live caller and no truck/machine parameter | capacity.ts#schedulableCrewSlots:483-496; only public re-exports at public/engine.ts:806, engine-operations.ts:142; live path crewSlotsAfterReserves at scheduler/index.ts:693 | Wire with slot params or remove and fix scheduler.md#Capacity |
| Medium | `get_action_capacity` headline crewHours ignores reserve | registry/scheduler.ts:245-250 vs availableCrewHours:261 | Make crewHours reserve-adjusted or rename to nominalCrewHours |
| Medium | No bound/schedulable truck-slot fields in capacity readout | registry/scheduler.ts:263-272 exposes trucks only; dispatch gate at scheduler/index.ts:1357-1358,1413-1416 | Expose boundTrucks + schedulableTrucks |
| Low | One-slot floor after reserve not surfaced to agent | capacity.ts#crewSlotsAfterReserves:468-476 | Document in tool description |

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
