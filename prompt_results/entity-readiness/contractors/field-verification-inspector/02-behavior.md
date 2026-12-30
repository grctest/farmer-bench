# 02 — What it actually does versus what it only records

**Stage verdict: Partial.** `evaluateVerificationCheck` computes PASS/ISSUE_FOUND from persisted `WorkOrderEffectData` (and state-derived audit readings/records), and the outcome does gate notices, rework hours, downstream charges/docks and the `auditReady` credit predicate. It is not merely a stored label. However the clean-audit credit the outcome gates is unreachable (FVI-01), the `stand_count` rework path is broken by an invariant (FVI-02), and several check kinds only record a finding without a consequence.

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `verify_field` / `verify_ecosystem_credits` registry entries (see [01-identity-discovery.md](01-identity-discovery.md)) | source-verified |
| Reachable | Pass | Handler accepts a complete prior order and a machine/operator (or standalone); reachable in a standard opening run | source-verified |
| Executed | Pass | `evaluateVerificationCheck` reads `effectData`, `auditReadings`, `workerSkill`, `machineCondition`, `calibrationOverdue`; `recordVerificationOutcome` persists the outcome | source-verified (no runtime probe) |
| Effective | Partial | PASS/ISSUE drives `notices`, `priceMissingRecord`, stand_count re-plant, spray neighbour hit, feed 1,500¢, bin 5% inventory dock, calibration 5,000¢; but `cleanAuditCreditCents` can never pay (FVI-01) and stand_count issue is rolled back (FVI-02) | source-verified |
| Observable and recoverable | Partial | `get_verification_status` exposes outcome counts/rework; `ISSUE_FOUND` has rework hours but no explicit rework tool; most kinds create no follow-up work order | source-verified |
| Settled and durable | Partial | Outcome persists in `extendedSystems.verification` across ticks; credit settlement path exists but is unreachable | source-verified |
| Repeatable and economical | Partial | Outcomes are recorded per day; repeat days re-charge (FVI-08); credit has no economic value if it cannot pay | source-verified |

## Trace

- **Public tool/action.** `verify_field` (`domain: scheduler`, `phase: M/A/E`) with `workOrderId` + check kind + machine/operator; `verify_ecosystem_credits` with `recordId`/`fieldId`/`loggedActions`/`practice`.
- **Handler.** `schedulerToolEntries` `verify_field`; `advancedSystemsToolEntries` `verify_ecosystem_credits`.
- **Engine mutation.** `evaluateVerificationCheck` (pure) returns `{finding, reasons, reworkHours}`; `recordVerificationOutcome` appends a `VerificationRecord`; `verifyEcosystemCreditsFromState` validates evidence and issues credits.
- **Scheduler/Night caller.** `verify_field` creates a completed `verify_field` work order synchronously. `runTick` carries the state forward; Night ecosystem settlement consumes verified records. `scheduler-verification.ts#priceMissingRecord` is the tool-side consumer of `missing_record:` reasons.
- **Persisted state and invariants.** `extendedSystems.verification.outcomes` (bounded at `MAX_VERIFICATION_OUTCOMES = 200`), `traceabilityCreditCents`, `creditSettlementYearIndex`; `assertVerificationState` checks shape and credit/gate agreement. The stand_count follow-up order violates the `plant_crop` invariant (`seedUnits > 0`) and is rejected (FVI-02).
- **Observation/alert.** `domainObservationAlerts` adds a `verification:audit_readiness` alert pointing at `get_verification_status` whenever verification exists and `auditReady` is false; `get_verification_status` is the main readout.
- **Ledger/NAV.** Downstream charges post via `postLedgerEntry`; `traceabilityCreditCents` is scored in `environmentalQualityBreakdown` but only when `cleanAuditCreditCents` is 5,000 (unreachable).
- **Gate verification.**
  - `dig_check` / `stand_count`: `plant_crop` effect, planter depth, pop target, plate/meter, tender flag, skill.
  - `coverage_check` / `spray_card`: `spray_field` effect against `SPRAYER_BOUNDS` (nozzle, pressure, boom, water volume); `spray_card` adds calibration status.
  - `loss_check` / `bin_probe`: `harvest_crop` effect against `COMBINE_BOUNDS`; `bin_probe` adds persisted moisture.
  - `feed_audit`: persisted ration components vs spec length; no field effect required.
  - `calibration_check`: only `input.calibrationOverdue === true`, which the handler never supplies (FVI-05).
- **Findings.** FVI-01, FVI-02, FVI-05, FVI-06, FVI-11, FVI-16.
- **Runtime status.** Not re-probed.
