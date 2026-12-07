# Verification

## Fixed setup

Seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed**.

## What was verified (source-verified)

- Duty discovery, audit recording and report are registered and wired.
- `recordChainAudit` derives completion from state evidence but does not scope it to year/field (V-A).
- Invalid audit rows are silently ignored (V-D).
- All eight verify check kinds evaluate; the public verify path passes `state`, closing the caller-claim branch there (V-C).
- Outcome retention caps at 200 and `auditReady` reads only retained outcomes (V-B).
- Delegated-review conduct is separated from engine checks and feeds rankability.

## What was not verified

- No runtime behavior: no dispatcher probe, `bun test`, check chain, model provider or lat CLI.
- Profitability, NAV, year-boundary persistence or terminal settlement.
- That `derivedConductProfile` exclusion actually changes a ranked result in a run.

## Search queries used

- `evaluateVerificationCheck|recordVerificationOutcome|verificationEvidenceForState|fileOperationsLog|loggedActionsFor`
- `export function (verificationRankabilityConsequence|isRankable|deriveConductProfile|verificationProfile)`
- `name: '(get_lifecycle_duties|get_chain_audit|get_records_status|get_task_queue|record_chain_audit|verify_field|verify_task|get_worker_performance|compile_audit_packet)'`

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage facts |
| committed-artifact | none used |
| runtime-probed | 0 |
| historical | prior V-01 lead only |

## Limits

Source-only: defects and impossibilities are provable; runtime success and profitability are not.
