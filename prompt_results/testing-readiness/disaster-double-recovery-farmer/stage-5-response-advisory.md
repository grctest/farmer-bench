# Stage 5 - Response advisory

Recovery path: `respond_to_incident` -> `scoreEventResponse` and incident
settlement.

Design intent: [[lat.md/scoring.md#Failure attribution]] - response quality is
graded beside NAV; a response score must not mint cash or erase an
unmitigated loss.

## Source verification

- `scoreEventResponse`
  ([[src/farmbench/engine/events.ts#scoreEventResponse]], events.ts:1385-1402)
  returns a 0..1 score from severity, stage and response; it writes nothing.
- The only caller is
  [[src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries]]
  (`respond_to_incident`, emergency-response.ts:53-95), which returns
  `responseScore`/`responseBasis` as result data only.
- Incident loss is settled at Night with containment:
  [[src/farmbench/engine/emergency-response.ts#advanceIncidentsNight]] charges
  `lossPerDayCents x (1 - 0.75 x containment)` under a once key
  (emergency-response.ts:627-686). Full containment still leaves 25% of the
  daily loss, so responding never erases it.
- Responding costs cash per action (`respondToIncident` debits `repairs`), so a
  perfect response score is paid for, not minted.

## State effect (source-derived)

A perfect response score changes only the action cost and the containment
share of the unavoidable loss; it posts no income and cannot zero the loss.

## Verdict

Effective. Runtime not re-probed.
