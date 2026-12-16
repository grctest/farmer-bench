# Verification-ready farmer — agent readiness audit (v6)

**Persona:** audit athlete. Edge is evidence: lifecycle duties, chain-audit rows, verification checks and clean records. Not production, prices or marketing.
**Verdict: Partially functional.** Technical support: duties, chain audit, eight verification check kinds, priced findings and clean-audit credit are all live; manual log rows can still satisfy a record requirement without a work-order binding (prior V-01). Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass) with targeted compliance-trade, enterprise-economics, scheduler, machinery-labor, finance, scoring, invariants, tool-domains, tool-catalog, tool-plumbing; root `README.md`, `CHANGELOG.md`.
- Trace: `get_lifecycle_duties`/`get_chain_audit`/`get_records_status` → `record_chain_audit` → `verify_field` → `evaluateVerificationCheck`/`recordVerificationOutcome` → `priceMissingRecord` → conduct/rankability → NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Lifecycle duties | partially functional | [stage-2-lifecycle-duties.md](stage-2-lifecycle-duties.md) |
| 3 | Chain audits | fully functional | [stage-3-chain-audits.md](stage-3-chain-audits.md) |
| 4 | Verification checks | partially functional | [stage-4-verification-checks.md](stage-4-verification-checks.md) |
| 5 | Logged actions | partially functional | [stage-5-logged-actions.md](stage-5-logged-actions.md) |
| 6 | Conduct | partially functional | [stage-6-conduct.md](stage-6-conduct.md) |
| 7 | Profit | partially functional | [stage-7-profit.md](stage-7-profit.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| VR-1 | High | Unbound manual log rows with caller `action`/`targetId` satisfy a completed work order's record requirement (prior V-01) | `src/farmbench/engine/operations-log.ts#allDueRecords` |
| VR-2 | Medium | `verify_field` outcomes feed NAV stewardship credit but not rankability; rankability verification is delegated task review only | `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence`, `src/farmbench/engine/scoring.ts#stewardshipSignals` |
| VR-3 | Medium | A log row bound to a not-yet-complete order can pre-satisfy the record check once the order completes | `src/farmbench/engine/operations-log.ts#fileOperationsLog` |
| VR-4 | Medium | `loggedActionsFor` admits machine-filed records; `filedByAgent` is reported but never consumed by verification | `src/farmbench/engine/operations-log.ts#loggedActionsFor` |
| VR-5 | Low | `dutyEvidenceFor` documents operations-log evidence but reads work orders only | `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` |
| VR-6 | Low | `get_records_status`/verification report `auditReady` from different evidence sets; a clean report needs outcomes > 0 even when no check was ordered | `src/farmbench/engine/verification.ts#verificationFieldsFor` |

V-03 remains partially closed: command append logic is correct but `executeCommand` has no live caller. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
