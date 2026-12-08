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

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified only; runtime not re-probed):

- **V-A (Confirmed, High)** - `dutyEvidenceFor` still has no year or field predicate (`chain-audit.ts:100-114`), the persisted status is consumed unchanged (`:138-146`), and `chainAuditReport` reports the latest record per duty with no year filter (`:41-91`) while `traceable` requires all duties complete (`:94-98`).
- **V-B (Medium, Confirmed)** - the 200-record cap still drops the oldest rows (`verification.ts:689`, `:786-788`); `currentVerificationOutcomes` reads only retained rows (`:745-754`); `auditReady` and the 5000c credit derive from them (`:868-918`).
- **V-C (Confirmed, Low)** - `claimedRecorded` is still gated on `state === undefined` (`verification.ts:305-315`) and the public verify handler passes `state` (`scheduler.ts:803`). `file_log_entry` binds a manual row only to an existing order with a matching operation (`operations-log.ts:199-222`), so the prior High V-01 claim is not supported at the public surface; only direct engine-API callers remain exposed (`engine-core.ts:225` re-export).
- **V-D (Invalidated at the tool surface)** - `record_chain_audit` now validates duty/chain/evidence tool and returns `VALIDATION_ERROR` with allowed values (`foundation.ts:1110-1162`); the silent no-op survives only in the engine function for direct callers (`chain-audit.ts:131,136`).
- **NEW-01 (New, Low)** - the handler echoes the requested `status` and returns `records.at(-1)` as `record` (`foundation.ts:1143-1147`, `:1164-1181`), while `recordChainAudit` can persist a downgraded status and replace a duplicate in place (`chain-audit.ts:138-182`).

What could not be re-verified: any runtime behaviour (no dispatcher probe, `bun test`, check chain, model provider or lat CLI), profitability/NAV, year-boundary persistence, terminal settlement, and whether conduct exclusion changes a ranked result.

Queries used in this pass: `claimedRecorded|loggedActions`; `workOrderId|fileOperationsLog|file_log_entry`; `chainAuditTraceable|report\.traceable|\.traceable`; `record_chain_audit` in `foundation.ts`; `evaluateVerificationCheck` in `public/engine-core.ts`.

Evidence-class summary: every enhancement claim is **source-verified** (file:line); none is committed-artifact, runtime-probed or historical. Runtime remains "not re-probed".
