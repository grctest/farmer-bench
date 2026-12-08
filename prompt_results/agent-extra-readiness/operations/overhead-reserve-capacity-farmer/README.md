# Overhead-reserve capacity farmer audit

Lens: per-phase overhead reserve, crew-hour slots and truck-slot bounds really constrain dispatch. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Overall verdict

**Partially functional.** The overhead reserve is genuinely deducted from dispatch and reported by `get_action_capacity`, and the crew-hour budget gates operator slots. Weaknesses: the reserve is always derived with the default (non-peak) season phase, one documented slot helper has no live caller, and truck binding is not observable as remaining slots.

**Enhancement pass:** verdict unchanged (**Partially functional -> Partially functional**). Re-verified: 3 confirmed, 1 corrected (F11-4), 0 invalidated, 1 new (NEW-01). See [findings-and-fixes.md](findings-and-fixes.md).

**Technical result:** reserve -> `crewSlotsAfterReserves` -> `availableSlots` is one live chain in the scheduler and the capacity tool.
**Economic result:** capacity is scarce in low-hour phases, so the reserve can prevent dispatch; the peak-season multiplier documented for planting/harvest/calving never raises it in live code.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Capacity report | [stage-2-capacity-report.md](stage-2-capacity-report.md) | Partial (truck slots) |
| 3 Reserve derivation | [stage-3-reserve-derivation.md](stage-3-reserve-derivation.md) | Partial (peak phase never passed) |
| 4 Crew-hour slots | [stage-4-crew-hour-slots.md](stage-4-crew-hour-slots.md) | Functional |
| 5 Schedulable slots | [stage-5-schedulable-slots.md](stage-5-schedulable-slots.md) | Partial (legacy helper dead) |
| 6 Defaults | [stage-6-defaults.md](stage-6-defaults.md) | Partial (base trucks unused) |
| 7 Overload probe | [stage-7-overload-probe.md](stage-7-overload-probe.md) | Functional (queues) |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Not verifiable at runtime |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification: [verification.md](verification.md).

## Key sources

- `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`, `#availableCrewHours`, `#schedulableCrewSlots`, `#crewSlotsAfterReserves`, `#DEFAULT_CAPACITY_RESOURCES`
- `src/farmbench/tools/registry/scheduler.ts#get_action_capacity`
- `src/farmbench/engine/scheduler/index.ts#runScheduler` (reserve -> slots, 758-773)
- `lat.md/scheduler.md#Capacity`, `#Crew capacity caveat`, `lat.md/machinery-labor.md#Hiring, morale, and comp`
