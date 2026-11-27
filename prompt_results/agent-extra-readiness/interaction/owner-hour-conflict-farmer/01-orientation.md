# Stage 1 — Orientation

The agent should see owner availability, available hours and the `record_ancillary_income` tool before booking off-farm work.

## Intent (docs)

`lat.md/community-welfare.md#Owner work capacity` and `#Owner wellbeing` define finite owner hours and injury/illness availability.

## Source-verified

- `src/farmbench/engine/observe.ts:2609-2642` derives `state.extendedSystems?.ownerInjury`, calls `ownerStatusPayload({ ownerInjury, ... })` (`:2618-2621`) and `ownerHoursForState(state)` (`:2622`), then publishes `ownerHoursUsed`/`ownerHoursBudget` (`:2641-2642`). `ownerStatusPayload` (`wellbeing-system.ts#ownerStatusPayload:433-467`) includes `unavailable`, `condition`, `recoveryDaysRemaining`, `capacityMultiplier`, `severity`, `cause` and `blockedCapabilities`.
- `record_ancillary_income` is registered at `tools/registry/finance.ts:1940-1945` with a description that explicitly mentions off-farm hours, wage, phase/season caps and cost netting; `engine/observe-views.ts:1100` names it as an enabling tool.

## Verdict

**Works.** The provider can see injury/illness, hour budget and the enabling tool before committing.
