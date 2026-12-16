# Stage 3 — Close-out action

Question: can the agent actually winterise and mutate the system state?

## What works

- **source-verified** `winterise_irrigation` is a registered field-work tool
  (`src/farmbench/tools/registry/field-work.ts:493`, action `winterise`) that creates a work
  order via `createWinteriseIrrigationWorkOrder`; completion writes
  `winterisedYearIndex`/`winterisedDay` on the field (`src/farmbench/engine/water-rights.ts:1173`).
- **source-verified** the action is a real work order (machine/operator/hours) with a priced
  close-out, not a free toggle.

## Gaps

- **source-verified** `servicePivot` (`src/farmbench/engine/water-operations.ts:629`) services
  pivot uniformity; it does not stamp winterisation. An agent that calls `servicePivot` in
  autumn and reads `ALREADY_CONTAINED`/uniformity gain may believe the system is closed out
  when it is not. The prompt's "[Medium] `servicePivot` still does not winterise" is
  confirmed (though the dedicated `winterise_irrigation` tool does exist).
- There is no single "close out irrigation" verb that combines winterise + drain + service, so the agent must know the right tool.
- `manage_water_ops` exposes frost arming, trough heating, pivot service and outlet control, but no winterise action.

## Fix

- Add a `winterise` action to `manage_water_ops` (or make `servicePivot` stamp winterisation when past day 250) so the obvious verb does the right thing, and have it refuse or warn when the field is already winterised.
