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

## Enhancement pass

Re-verified against current source (all **source-verified**; runtime not re-probed):

- **F16-A:** `emergency-response.ts#advanceIncidentsNight` (556-650) still posts one
  loss per deadline window (dedupe `:601-604`, cap `:595-596`, increment `:633`) and
  `#incidentAlerts` (653-679) still omits `lossCount`/`lossPosted`/`lastLossAbsoluteDay`/
  cumulative cents. Fix valid as written; the optional `get_incident_status` exposure
  is already satisfied because the tool returns raw incidents
  (`tools/registry/emergency-response.ts:111`).
- **Resolved claims re-checked:** `indemnityCents` (`insurance-engine.ts:254`),
  `indemnityCentsFromPolicy` (`:264`), `settleDuePreventedPlanting` (`:447`) with
  dedupe (`:398-430`, `:461-548`) and Night caller `finance/lending-night.ts:126`;
  `insuranceAppealDecision` (`insurance-engine.ts:553`); `claimNoticeMet` /
  `claimPayoutCents` / `resolveNonCropLoss` (`non-crop-insurance.ts:103,120,669`);
  `liquidationPriority`/`debtDischarge` (`fsa.ts:214,229`); `bankruptcyReason`/
  `terminalSettlementPayout` (`scoring.ts:1516,1430`).
- **Minor stale reference (not material):** stage-5 cites `nonCropSettledClaimKey`
  at "line 1243-1259"; `:1243` is the call site in `tools/registry/insurance.ts`, the
  definition is `engine/non-crop-insurance.ts:378`.

Could not re-verify: runtime claim/settlement behaviour, 365-day survival and
profitability, and full non-crop coinsurance arithmetic (no dispatcher probe
authorized).

Evidence-class summary for this pass: source-verified for every re-checked claim;
committed-artifact 0; runtime-probed 0; historical = F16-02 carried note.
