# Capacity ceiling — overtime-and-fatigue farmer

## Verdict

**Partially guarded (spec drift).** The live capacity path is hours-aware, but the symbol cited by the prompt takes no hours argument and uses a legacy floor.

## Design intent (lat.md)

`lat.md/scheduler.md#Capacity` documents crew-hour capacity and overhead reserve; prompt §3.4 names `[[src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots]]` as the ceiling.

## Current-source verification

- **source-verified** `capacity.ts:483-496` — `schedulableCrewSlots(effectiveCrew, reserveHoursPerDay)` returns `max(1, effectiveCrew − 1)` for any positive reserve — a one-hand farm keeps a slot even with no productive hours. Its own comment (`:478-482`) says new callers should use `crewSlotsAfterReserves`.
- **source-verified** `capacity.ts:420-476` — `availableCrewHours`/`crewSlotsAfterReserves` return zero slots when `crewHours <= 0`; live callers are `scheduler/index.ts:94,693`, `tools/registry/scheduler.ts:192`, `tools/registry-work-order-activation.ts:988`.
- **source-verified (re-checked)** a repository-wide search finds `schedulableCrewSlots` only at its definition (`:483`) and public re-exports (`public/engine.ts:806`, `public/engine-operations.ts:142`) — no live engine caller.

## Observed state changes / rejection codes / score effects

- **source-verified:** exhausting the hours budget yields zero slots through `crewSlotsAfterReserves`/`get_action_capacity`; probing only the legacy helper would wrongly report a bypass.
- **Rejection codes:** capacity refusal at activation through the live helper. **Score effect:** none directly.

## Gap

The cited helper is a legacy slot-count function, not the authoritative ceiling. This is documentation/spec drift, not an actual overtime bypass.

## Fix direction (prose only)

1. Update `lat.md/scheduler.md#Capacity` and the prompt to cite `availableCrewHours`/`crewSlotsAfterReserves` as the ceiling and label `schedulableCrewSlots` legacy.
2. Optionally add an `requestedHours` parameter to the legacy helper returning 0 when the request exceeds `availableCrewHours`, keeping two-argument behavior.
3. Add a regression through `get_action_capacity` asserting zero slots when the hours budget is exhausted.

**Evidence: source-verified.**
