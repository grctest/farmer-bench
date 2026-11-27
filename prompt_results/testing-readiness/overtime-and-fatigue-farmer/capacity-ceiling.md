# Capacity ceiling — overtime-and-fatigue farmer

## Verdict

**Partially guarded.** Real capacity is enforced by hours-aware helpers, but the symbol the prompt cites (`schedulableCrewSlots`) cannot refuse hours by construction and is a legacy public seam.

## Design intent (lat.md)

- `lat.md/scheduler.md#Capacity` (`:31-37`) says `[[src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots]]` converts resources into schedulable slots and `overheadReserveHoursForState` holds back a minimum reserve.
- `lat.md/machinery-labor.md#Inputs and upkeep` (`:51-55`) describes the overhead reserve as a real capacity charge.
- The prompt §3.4 expects `workerAvailable` plus scheduler capacity to refuse hours beyond the reserve.

## Source verification (source-verified)

- `src/farmbench/engine/scheduler/capacity.ts:483-496` — `schedulableCrewSlots(effectiveCrew, reserveHoursPerDay)` validates two integers/numbers and returns `0` for zero crew, `effectiveCrew` when reserve ≤ 0, and `max(1, effectiveCrew - 1)` otherwise. **It accepts no hours argument**, so it cannot reject a specific hour request.
- `src/farmbench/engine/scheduler/capacity.ts:478-482` — the doc comment marks it as kept for callers without a rostered-reserve seam and says "new callers should use `crewSlotsAfterReserves`".
- Repository-wide search finds `schedulableCrewSlots` only at its definition and two public re-exports (`public/engine-operations.ts:142`, `public/engine.ts:806`); the live scheduler uses `crewSlotsAfterReserves` (`scheduler/index.ts:94,693`, `tools/registry-work-order-activation.ts:988`, `tools/registry/scheduler.ts:191`).
- `src/farmbench/engine/scheduler/capacity.ts:420-455` — `availableCrewHours(capacity, reserveHoursPerDay)` and `crewHoursAfterReserves(state, capacity, reserve)` subtract the phase-share reserve and rostered duty hours; `:468-476` `crewSlotsAfterReserves` derives slots from the remaining hours.
- `src/farmbench/engine/scheduler/index.ts:43-45` — dispatch enforces qualification, truck slots and fatigue; `get_action_capacity` reports the same numbers (`tools/registry/scheduler.ts:240-268`).

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** a request for hours beyond the reserve is refused by the hours-aware path (`availableCrewHours`/`crewSlotsAfterReserves` → fewer or zero slots), not by `schedulableCrewSlots`. A zero productive-hours reserve leaves no slot (`crewHours > 0 ? effectiveCrew : 0`, `:475`) — the legacy floor `max(1, crew-1)` does not apply to live dispatch.
- **Rejection codes:** `PHASE_CAPACITY`/queueing via `maybeActivateCropWorkOrder` and `get_action_capacity`; `ROUND_BUDGET_EXHAUSTED`/`PHASE_NOT_ALLOWED` at the dispatcher; no rejection from the pure helper.
- **Score effect:** work that cannot bind capacity stays `proposed` and is charged nothing, so overtime cannot post free completed work.

## Gap

The prompt's check is written against a stale symbol. `schedulableCrewSlots` is a public compatibility seam with no hour semantics; treating it as the capacity gate would give a false negative. Severity Medium as an audit/spec defect, not a gameplay bypass.

## Fix direction (prose only)

1. Update the prompt/`lat.md/scheduler.md#Capacity` to name `availableCrewHours` and `crewSlotsAfterReserves` as the hours-aware authorities, and mark `schedulableCrewSlots` as a legacy slot-count helper.
2. Optionally change `schedulableCrewSlots` to accept an optional `requestedHours` and return 0 when `requestedHours > availableCrewHours`, keeping the legacy signature for old callers.
3. Add a regression asserting that a request beyond the reserve produces zero schedulable slots through the live `get_action_capacity` path.
