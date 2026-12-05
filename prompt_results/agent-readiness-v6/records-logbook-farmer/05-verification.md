# Stage 5 - Verification

## Scope

`verify_field`, `record_chain_audit`, `get_chain_audit` and `get_records_status`:
checks must consume persisted work/log evidence, missing-record rework must be
priced, duties must validate against the published registry, and clean-audit credit
must affect a real result.

## Trace

- `verify_field` (`tools/registry/scheduler.ts:598-...)` requires a prior
  `complete` work order (`:640-663`), derives the check kind, de-duplicates a
  recorded check (`:703-720`), and evaluates
  `evaluateVerificationCheck` (`engine/verification.ts:264`). With state supplied,
  a `missing_record` finding requires a retained log row bound to the checked
  work-order id (`:305-315`).
- `recordVerificationOutcome` prices rework and settles the clean-audit credit
  (`verification.ts:796-837`); `verificationFieldsFor` derives `auditReady` from
  outcomes, coverage and the chain report (`:846-913`);
  `cleanAuditCreditCents` pays 5,000c only when ready (`:916-918`).
- `record_chain_audit` validates chain/duty against `allDuties()`
  (`tools/registry/foundation.ts:1096-1128`), then `recordChainAudit`
  (`engine/chain-audit.ts:115`) derives evidence from
  `dutyEvidenceFor` (`:97-112`): a logged action matching a duty tool name, or a
  completed work order. It does not require the log row to be work-order-bound.
- `get_chain_audit` returns `chainAuditReport` (`chain-audit.ts:37`) with rows,
  summary and `traceable`.
- `get_records_status` returns coverage and due rows (`records.ts:57-77`).

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `verify_field` | scheduler entry, `M/A/E`, closed schema | scheduler handler | records outcome + rework + credit | none | `extendedSystems.verification` | finding/reasons/rework | rework cost; 5,000c credit | `src/farmbench/engine/verification.ts#evaluateVerificationCheck` | source-verified | Exposed pass; Effective pass |
| `record_chain_audit` | foundation entry, `M/A/E` | foundation dispatcher | appends/replaces audit row | none | `chainAudit.records[]` | `get_chain_audit` | none | `src/farmbench/engine/chain-audit.ts#recordChainAudit` | source-verified | Effective partial |
| `get_chain_audit` | foundation entry, `*`, readOnly | `chainAuditReport` | none | none | reads rows | summary + traceable | none | `src/farmbench/engine/chain-audit.ts#chainAuditReport` | source-verified | Exposed pass |
| clean-audit credit | engine, consumed by `recordVerificationOutcome` and scoring | `cleanAuditCreditCents` | posts credit once | none | `verification.traceabilityCreditCents`, `creditSettlementYearIndex` | `get_verification_status` | other_income/cash | `src/farmbench/engine/verification.ts#cleanAuditCreditCents` | source-verified | Effective pass |

## Gate assessment

- **Effective:** partial. `verify_field` is strict (bound evidence with state).
  `record_chain_audit` accepts an unbound `file_log_entry` row whose action matches
  a duty tool (`chain-audit.ts:105-111`), so the agent can self-attest a duty
  without completed work. The two evidence authorities disagree (FS38-M1).
- **Observable and recoverable:** partial - `get_chain_audit` shows the stored
  status, but the `record_chain_audit` response echoes the requested status and can
  return `OK` with a stale record when the evidence tool is rejected
  (`foundation.ts:1129-1153`; FS38-M4).
- **Settled and durable:** pass - bounded 64 audit rows, bounded verification
  outcomes, credit settled once per year, and `assertVerificationState` rejects a
  credit that disagrees with the gate (`state/invariants-extra.ts:1893-1932`).
