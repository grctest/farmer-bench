# Stage 4 - Assignment gate

Does `evaluateWorkSafety` refuse uncertified assignments, and does `recordSafetyIncident` book
a real loss?

## Public surface

- `src/farmbench/engine/safety.ts#evaluateWorkSafety`, `#requiredSafetyCertification`,
  `#recordSafetyIncident`, `#SAFETY_INCIDENT_COST_CENTS`,
  `#certifiedRateMultiplier`.
- Callers: `src/farmbench/engine/task-assignments.ts#cdlGateForHaul`,
  `src/farmbench/tools/registry-work-order-activation.ts` (spray and haul activation).
- `recordSafetyIncident` callers: `src/farmbench/engine/infrastructure-assets.ts`
  (storage explosion, bale-fire spread).

## What the design docs promise

`lat.md/environmental-systems.md#Worker safety`: `evaluateWorkSafety` gates assignment;
`recordSafetyIncident` prices and records incidents; `certifiedRateMultiplier` is a hard rate
cut. `lat.md/compliance-trade.md#Employment compliance and PPE`: the spray order needs an
applicator and a WPS handler.

## Source trace

- `evaluateWorkSafety` maps `spray` -> `sprayer_applicator` (label violation), and
  `pesticide_handling` -> `wps_handler`, `truck_transport` (+ `cdlRequired`) -> `cdl`,
  `equipment_operation` -> `equipment_training`.
- Spray activation refuses an operator without `sprayer_applicator` (`NOT_CERTIFIED`) and then
  runs the WPS gate, refusing `REGULATORY_BLOCK`.
- Haul/transport activation runs `cdlGateForHaul` with the worker's real certifications and the
  engine-owned exemption radius; the owner is exempt inside the farm radius.
- `recordSafetyIncident` increments `state.safety.incidents`, posts a 5,000-cent
  `professional_fees` debit against cash and defers any uncovered amount to
  `accounts_payable`, and files a `SAFETY_INCIDENT` notice.
- `equipment_training` is enforced on T2/T3 machine purchase/lease
  (`equipment-acquisition.ts#machineTierAllowedFor`), not on daily operation.

## What works

- Uncertified spray and CDL assignments are refused with the missing certification named, and
  the gate reads only persisted worker certifications.
- Incident booking is a real balanced ledger loss with AP deferral when cash is short, and the
  count is persisted.
- Certification is earned by a paid seeded exam with bounded attempts and a cooldown
  (`attemptCertification`), so it cannot be self-declared.

## What is broken or missing for an AI agent

1. **`equipment_operation` is a gate with no caller (Low).** No production path calls
   `evaluateWorkSafety` with `task: 'equipment_operation'`; operating a machine is not gated by
   `equipment_training` (only acquiring high-tier equipment is).
2. **Worker injuries are not safety incidents (Medium).** `recordSafetyIncident` is never
   called for a Night worker injury; the injury posts a comp claim but not the incident record
   the status reads (see stage 1).
3. **No caller can record an incident (Low).** The function is engine-only; an agent cannot
   report one, and the incident count is not driven by anything the agent does except
   infrastructure fires/explosions.
4. **The owner bypasses certification gates inside the farm radius (Low).** `W-owner` passes
   with `certifications: []` for hauling under the exemption; documented, but it means the
   owner's heat exposure is only fatigue-gated (`fatigue >= 90`).

## How to fix

- Gate machine operation on `equipment_training` (or reduce the injury rate discount to the
  matching cert) so the published gate is reachable.
- Route worker injuries through `recordSafetyIncident` (or expose the injury count in the
  status) so counts and comp claims agree.
- Expose an incident-reporting action with engine validation.
- Keep the owner exemption but apply the same PPE/heat factors to owner work.
