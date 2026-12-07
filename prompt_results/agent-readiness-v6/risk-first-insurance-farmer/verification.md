# Verification

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## What was verified

- Every named symbol in the prompt exists at its cited owner (grep over
  `src/farmbench`), including `insuranceToolEntries`, `disasterAidToolEntries`,
  `programsToolEntries`, `emergencyResponseToolEntries`, `createInsurancePolicy`,
  `indemnityCentsFromPolicy`, `settleDuePreventedPlanting`, `insuranceAppealDecision`,
  `INCIDENT_PLAYBOOKS`, `advanceIncidentsNight`, `MAX_UNMITIGATED_LOSSES`,
  `evaluateDisasterAid`, `evaluateExtendedProgram`, `liquidationPriority`,
  `debtDischarge`, `bankruptcyReason`, `terminalSettlementPayout`.
- Insurance registry read end to end (insurance.ts, 1375 lines): caller APH/price/
  subsidy/premium-rate are ignored; claim documents are state-derived; loss and
  report days are validated; non-crop loss must be incident/event/book-value backed.
- Emergency-response engine read end to end (emergency-response.ts, 814 lines):
  bounded incidents, duplicate response rejection, 1.5× escalation cost, Night loss
  posting capped at 4 with deadline-key dedupe, alerts without loss-count.
- Night callers confirmed: `lending-night.ts:126` (prevented planting),
  `insurance-night.ts:268,310` (indemnity/readiness), `labor-system.ts:498`
  (incidents).

## What was not verified

- No dispatcher probe, no `bun test`, no check chain, no model provider, no lat CLI.
- No 365-day run; no seed-42 economic outcome; no proof that `invokeTool` routes a
  specific call successfully at runtime.
- Full non-crop coinsurance/lapse arithmetic and disaster-aid eligibility were
  spot-read, not exhaustively traced.

## rg / grep queries used

- `insuranceToolEntries|disasterAidToolEntries|programsToolEntries|emergencyResponseToolEntries`
- `createInsurancePolicy|indemnityCents|...|settleDuePreventedPlanting`
- `INCIDENT_PLAYBOOKS|openIncident|respondToIncident|advanceIncidentsNight|incidentAlerts|MAX_UNMITIGATED_LOSSES`
- `evaluateDisasterAid|evaluateExtendedProgram|acreageReportKey|liquidationPriority|debtDischarge|bankruptcyReason|terminalSettlementPayout`

## Evidence summary

- source-verified: 1 Low finding (F16-A) plus all stage wiring.
- committed-artifact: none consulted.
- runtime-probed: none.
- historical: prior note F16-02 treated as a lead only.
