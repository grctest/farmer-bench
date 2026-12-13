# Verification-ready farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/86-verification-ready-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` on 2026-12-13.
No dispatcher probe was authorized; runtime behavior is **not re-probed**.
Claims are **source-verified** unless labelled otherwise.

## Verdict

**Overall: Partially functional.**

- **Technical support: partially functional.** Duty discovery, chain-audit
  recording with state-derived evidence, all eight verification check kinds,
  priced findings and bounded persistence are live. But the documented
  rankability consequence for delegated review has no producer, an
  ISSUE_FOUND can never be marked reworked, and one caller string can write
  state that fails the next invariant.
- **Economic result: not established.** No fixed-seed season was run. The
  clean-audit credit is 5,000 c once per run and only when every gate is
  clean; source cannot show the persona is profitable.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon -
recorded; runtime not re-probed.

## Documents

| File | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-lifecycle-duties.md](02-lifecycle-duties.md) | 2. Lifecycle duties |
| [03-chain-audits.md](03-chain-audits.md) | 3. Chain audits |
| [04-verification-checks.md](04-verification-checks.md) | 4. Verification checks |
| [05-logged-actions.md](05-logged-actions.md) | 5. Logged actions |
| [06-conduct.md](06-conduct.md) | 6. Conduct |
| [07-profit.md](07-profit.md) | 7. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | all |
| [verification.md](verification.md) | method and limits |

## Headline findings

- **High VR-01** - the documented `UNVERIFIED_DELEGATED_WORK` rankability
  exclusion is unreachable: no production caller passes verification
  telemetry into `shouldExcludeFromRanking` (`season/attempt.ts:576`,
  `runner/results.ts:416`), and `UNVERIFIED_DELEGATED_WORK` has no producer
  outside `runner/rankability.ts`.
- **High VR-02** - `reworkComplete` has no writer, so once an `ISSUE_FOUND`
  is recorded, `verificationFieldsFor` keeps `openIssue` true for the year
  and `auditReady` can never recover (`engine/verification.ts:875-886`).
- **High VR-03** - `record_chain_audit` accepts an unbounded `note`, while
  `assertChainAuditRecord` caps it at 2,000 chars
  (`invariants-advanced-systems.ts:1045`); an oversized note persists and
  fails the next tick's invariant.
- **Medium VR-04** - `dutyId` is resolved across chains by first match, and
  a mismatched `evidenceTool` makes `recordChainAudit` return state
  unchanged while the tool reports `OK` (`foundation.ts:1185-1213`;
  `chain-audit.ts:130-146`).
- **Medium VR-08** - `get_lifecycle_duties` advertises the aquaculture chain,
  which `record_chain_audit` and `chainAuditReport` cannot record.
- **Medium VR-06** - prior V-01 is partially closed: with `state` supplied,
  a manual unbound log row cannot satisfy the verify record check
  (`verification.ts:305-315`), but `recordsDue`/`operationsLogCoverage`
  still count it (`operations-log.ts:268-275`), so coverage can read 100%
  while verification reports `missing_record`.
- **Medium VR-07** - the clean-audit gate reads a 200-entry bounded outcome
  list across all years, so last year's ISSUE can block this year's credit.
