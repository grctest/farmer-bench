# Gate 6 - Observable and actionable

`STRUCTURE_STORM_DAMAGE`, incident alerts, `lowGeneratorReserveAlert`,
`waterSystemStatus` and structure observations disclose cause, ids and deadline.

## Verified (source-verified)

- Storm/flood notices name damaged structure/asset ids and the event id.
- Incident alerts name the incident, severity and response tool.
- `lowGeneratorReserveAlert` publishes the reserve and `refuel_generator`.
- `waterSystemStatus` publishes supply/freeze/burst state.
- Fuel leak posts a once-keyed notice with the containment/cleanup cost.
- Outage fuel exhaustion notice names `refuel_generator`.
- Greenhouse fault and disease notices expose the fault window.
- Structure observations show condition, capacity and resale.

## Gaps

- Protected energy shortfall emits no notice (F2).
- A damaged protected structure's lowered condition does not change the
  published yield multiplier, so the overstatement is invisible (F1).

## Verdict

Actionable for implemented losses; the protected-benefit overstatement is not
disclosed.
