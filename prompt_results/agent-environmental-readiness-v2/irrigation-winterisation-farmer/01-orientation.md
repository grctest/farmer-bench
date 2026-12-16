# Stage 1 — Orientation

Question: does the agent see irrigation-system presence, winterisation status and the deadline?

## What works

- **source-verified** `get_winterisation_status`
  (`src/farmbench/tools/registry/infrastructure.ts:593`) reads each irrigated field's standing,
  `deadlineDay: WINTERISATION_DEADLINE_DAY` (280), days remaining, overdue state and burst
  repair cost, with `enablingTool: 'winterise_irrigation'`.
- **source-verified** the tool only lists fields that `hasIrrigationSystem` accepts (a water
  right/well record or a pivot uniformity marker), so a dryland field cannot manufacture
  winterisation liability.
- **source-verified** `get_water_status` also projects the same winterisation fields
  (`src/farmbench/tools/registry/water.ts:285`).

## Gaps

- The status read does not say whether a burst is currently active (`burstUntilDay`) or
  whether irrigation is locked by `pipeBurstIrrigationGate`; the agent must inspect the field
  record.
- The read does not quote the 6,000c pre-deadline close-out cost beside the 65,000c burst cost.

## Fix

- `src/farmbench/tools/registry/infrastructure.ts#get_winterisation_status`: add
  `burstActive`, `irrigationLocked` and `closeOutCostCents` from the existing helpers.
