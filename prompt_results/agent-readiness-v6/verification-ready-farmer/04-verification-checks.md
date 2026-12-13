# Stage 4 - Verification checks

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional as a check engine; partially functional as a
recoverable audit.** All eight check kinds are admitted and evaluated,
findings price downstream effects, and outcomes persist idempotently. But an
issue can never be marked reworked, and readiness is computed across a
bounded all-year outcome list.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `verify_field` `action=verify`, M/A/E | `scheduler.ts:603-680`; 8 kinds | scheduler entry | creates `verify_field` order | immediate complete | `workOrders` | notices | - | `src/farmbench/tools/registry/scheduler.ts:603` | source-verified |
| Reachable | prior order | `WORK_ORDER_ID_ANY_OF` | - | - | - | requires `complete` | `UNKNOWN_WORK_ORDER`/`WORK_ORDER_NOT_COMPLETE` | - | `scheduler.ts:681-700` | source-verified |
| Reachable | machine/operator | - | - | - | - | - | `UNKNOWN_ID`, `MACHINE_OUT_OF_SERVICE`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `OVER_CAPACITY` | - | `scheduler.ts:720-790` | source-verified |
| Executed | 8 kinds | `VERIFY_CHECK_KINDS` | `evaluateVerificationCheck` | outcome | - | - | reasons | - | `src/farmbench/engine/verification.ts:264-588` | source-verified |
| Executed | check-order completion | - | `createWorkOrder`/`activate`/`advance`/`complete` | synthetic verify order | - | id `<n>-V` from high-water | - | checker wage | `scheduler.ts:836-925` | source-verified |
| Effective | priced findings | - | - | downstream | - | notice `NOTICE-VERIFY-<id>` | `VERIFY_ISSUE`, `MISSING_RECORD_REFILE`, `VERIFY_RESEED`, `SPRAY_DRIFT_RECORD`, `FEED_RATION_CORRECTION`, `BIN_SPOILAGE_RESPONSE`, `CALIBRATION_FIX` | cash/inventory/standing | `scheduler.ts:946-1092` | source-verified |
| Settled | persisted outcome | - | `recordVerificationOutcome` | appends bounded record | - | `MAX_VERIFICATION_OUTCOMES = 200`, key per order/check/year/day | `get_verification_status` | clean-audit credit | `verification.ts:757-843` | source-verified |
| Observable | duplicate same day | - | `verificationOutcomeFor` | none | - | - | `duplicate: true` | - | `scheduler.ts:701-721`; `verification.ts:704-718` | source-verified |

## Trace

- `verify_field` requires a completed prior order, validates an optional zone
  against the field, defaults the check from the operation
  (`checkKindForOperation`) and rejects an unknown kind with the valid list
  (`scheduler.ts:681-720`).
- Non-standalone checks require a serviceable machine and an available
  operator; feed audit and calibration check are standalone and use a
  synthetic `STANDALONE-AUDIT` reserve (`scheduler.ts:720-790, 861-880`).
- `evaluateVerificationCheck` consumes the prior order's settings, machine
  condition (< 50 is a finding), operator skill (dig/feed floor 0.5),
  calibration overdue, and persisted audit readings; the eight kinds each
  map to concrete reasons (`verification.ts:264-588`).
- Findings price real effects: missing records debit labour (capped 5,000 c),
  stand counts propose a reseed order, spray cards dock neighbour standing,
  feed audits post 1,500 c, bin probes write down 5% of the affected lot,
  calibration checks post 5,000 c (`scheduler.ts:946-1092`).
- Outcomes are appended once per key and capped at 200
  (`verification.ts:757-843`). `verificationFieldsFor` computes `auditReady`
  from latest outcomes, missing records, year issues, 100% log coverage and a
  traceable chain report (`verification.ts:846-913`); `cleanAuditCreditCents`
  pays 5,000 c once per run when that gate flips (`verification.ts:796-838`).

## Findings

- **VR-02 (High).** `openIssue` clears only on a later record with
  `reworkComplete === true` (`verification.ts:875-886`), but no caller ever
  sets `reworkComplete` (only read at `verification.ts:777, 884`). After one
  `ISSUE_FOUND`, `auditReady` stays false for the rest of the year and the
  clean-audit credit is unreachable. Fix: stamp `reworkComplete` when the
  follow-up is settled, or accept a later PASS for the same order/check.
- **VR-07 (Medium).** `auditReady` requires every retained outcome to be
  PASS across all years (`verification.ts:909`) while `openIssue` is
  year-scoped; a prior-year ISSUE remains in the 200-entry list and blocks a
  new year's credit until evicted. Fix: scope the all-PASS test to the
  current year or to latest-per-pair.
- **VR-12 (Low).** Ration correction, recalibration and bin spoilage are
  posted without an `ignoredArgs`/caller echo, but the caller supplies no
  readings (they are state-derived), so this is only a documentation gap.
