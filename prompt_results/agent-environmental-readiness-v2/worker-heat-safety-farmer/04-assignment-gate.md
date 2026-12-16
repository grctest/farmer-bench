# Stage 4 — Assignment gate

Question: does `evaluateWorkSafety` refuse uncertified assignments and does `recordSafetyIncident` book a real loss?

## What works

- **source-verified** `src/farmbench/engine/safety.ts#evaluateWorkSafety` returns a `SafetyGate`
  with reasons; spraying without `sprayer_applicator` is a label violation, and
  `pesticide_handling`/`equipment_operation`/CDL hauling without the required certificate is a
  regulatory block. `requiredSafetyCertification` is an exhaustive task match.
- **source-verified** `recordSafetyIncident` increments `safety.incidents`, posts
  `professional_fees` debit of `SAFETY_INCIDENT_COST_CENTS` with cash and `accounts_payable`
  split by affordability, and emits a notice. It cannot be truncated away by a cashless farm.
- **source-verified** the gate and the incident record feed the worker-injury path and
  workers' comp claims in the Night pass.

## Gaps

- The gate only covers certification; it does not refuse an assignment on heat, fatigue or PPE shortage (those only scale the rate).
- `recordSafetyIncident` is an engine helper; there is no agent tool to inspect or contest an incident, and the cost is a flat constant.

## Fix

- Add heat/fatigue refusal reasons (e.g. heat factor above a published ceiling with no rest action) and an enabling `rest_worker` hint.
- Publish the incident list with category/day on `get_safety_status` instead of only a count.
