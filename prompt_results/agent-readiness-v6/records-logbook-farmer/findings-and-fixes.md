# Findings and fixes

Re-derived on 2026-12-29 from the current tree. Evidence class:
**source-verified** for every finding (no runtime probe).

Prior prompt note: *"M-38-1 — `allDueRecords` matches by action/targetId only"*
does **not** hold in the current source; the match is bound by `workOrderId`
and `action`. Treat M-38-1 as **closed** (see F-38-R1). The note's other
statement — *"M-38-3 is intentional design, not a defect"* — is respected and
not re-reported.

---

## F-38-1 — High: audit-readiness gate and clean-audit credit are unreachable

**Where:** `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor`,
`src/farmbench/engine/chain-audit.ts#chainAuditReport`,
`src/farmbench/engine/verification.ts#verificationFieldsFor`,
`src/farmbench/engine/verification.ts#cleanAuditCreditCents`.

**Claim (source-verified).** `chainAuditReport` requires all duties of all
five `LIFECYCLE_CHAINS` (crop-season 8, dairy-day 4, apiary-season 4,
livestock-herd 10, value-added 6). `dutyEvidenceFor` only recognises a
completed work order whose `operation` equals the duty id or is in
`duty.toolNames`, plus a single value-added production branch. Duties such as
`soil-test`, `dry-store`, `sell`, all `dairy-day`/`apiary-season` duties and
most `livestock-herd` duties have no state-derived evidence path, and
`recordChainAudit` downgrades a caller `complete` without evidence to `missing`.
Therefore `summary.complete < summary.total` for every run, `traceable` is
always false, `auditReady` is always false and `cleanAuditCreditCents` is
always 0. `get_verification_status` will permanently list `chain_duties` in
`unmetPrerequisites`.

**Fix.** Make duty applicability farm-scoped and evidence-complete:
- add a per-chain `applicable(state)` predicate (enterprise present or chain
  selected) and/or a per-duty `evidence(state)` evaluator consulted by
  `dutyEvidenceFor`;
- change `chainAuditReport` to enumerate only applicable chains when computing
  `summary.total`/`traceable`;
- extend `dutyEvidenceFor` for direct-tool duties (e.g. `sell` from persisted
  lots/contracts, `soil-test` from `soilTests`, `dry-store` from storage
  records, `milk`/`cool` from `dairy` lot state) so a duty can reach `complete`
  without a work order.

**Positive regression.** A crops-only farm with a completed `plant`/`spray`/
`harvest`/`fertilize` workflow, 100% operations-log coverage and a passing
verification check must yield `get_verification_status.auditReady === true`,
`cleanAuditCreditCents === 5000`, and exactly one 5,000c `cash`/`other_income`
ledger posting.

**Negative regression.** A farm missing one applicable duty, or with an open
`ISSUE_FOUND` outcome or coverage < 100, must yield `auditReady === false`,
`cleanAuditCreditCents === 0`, and no ledger posting.

---

## F-38-2 — Medium: record-gap observation alerts carry no enabling tool

**Where:** `src/farmbench/engine/operations-log.ts#operationsLogAlerts`;
consumed at `src/farmbench/engine/observe-views.ts` (`alertFanIn` includes
`...operationsLogAlerts(state)`).

**Claim (source-verified).** Alerts are `{id, kind, message, severity}` only.
They lack `enablingTool` and structured `data` (work-order id, action,
target). A text-only agent sees the gap but not the tool that closes it,
contrary to the observation contract (`lat.md/tools.md` — alerts name the
enabling tool).

**Fix.** Return `enablingTool: 'file_log_entry'` and
`data: { workOrderId: due.workOrderId, action: due.action, targetId: due.targetId }`
from `operationsLogAlerts` (mirroring `noticeEnablingTool`/`resolveEnablingTool`).

**Positive regression.** Observation contains an alert for a missing bound
record with `enablingTool === 'file_log_entry'` and the work-order id.

**Negative regression.** After the bound entry is filed, no such alert appears.

---

## F-38-3 — Medium: `get_upcoming_obligations` omits compliance filing deadlines

**Where:** `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines`.

**Claim (source-verified).** `upcomingNamedDeadlines` never iterates
`COMPLIANCE_FILING_REQUIREMENTS`. The prompt names `get_upcoming_obligations`
as the orientation surface for filing deadlines, but it only sees the FSA
deadlines, loans, options/futures/contracts and certification expiries.
Compliance filing deadlines are visible only through `get_observation`'s
named-deadline wall (`observe-alerts.ts` lines ~1078–1097) and
`get_nmp_status.requirements`.

**Fix.** Add a loop over `COMPLIANCE_FILING_REQUIREMENTS` in
`upcomingNamedDeadlines`, skipping requirements with no static `dueDay` and any
already filed this crop year (via `complianceFiledDay`), emitting
`{id: 'compliance_filing:'+id, dueDay, enablingTool: 'file_report'}`.

**Positive regression.** On day 100, `get_upcoming_obligations(horizonDays: 60)`
returns `compliance_filing:acreage_report` due day 137 with
`enablingTool: 'file_report'`.

**Negative regression.** After `file_report(report_type: 'acreage_report')`,
that row disappears for the crop year.

---

## F-38-4 — Medium: chain duty evidence is not season- or year-scoped

**Where:** `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor`.

**Claim (source-verified).** A completed work order from any year or outside
the chain's `[seasonStartDay, seasonEndDay]` satisfies a duty. Conversely the
value-added branch restricts to the current clock year. A duty completed early
cannot be distinguished from one completed before its window.

**Fix.** Pass `chain` start/end and `state.clock.yearIndex` into the evidence
predicate, require `order.lastProgressTick`/`createdTick` to resolve inside the
chain window and the current crop year, and align the value-added branch to the
same rule.

**Positive regression.** A `plant` work order completed inside the crop-season
window evidences `crop-season/plant`; a completed order from day 10 (window
60..330) does not.

**Negative regression.** Evidence present only in `yearIndex 1` must not mark
a duty complete in `yearIndex 0`.

---

## F-38-5 — Low: `movement_records` deadline is caller-controlled

**Where:** `src/farmbench/tools/registry/compliance.ts` (named-requirement
branch of `file_report`); `complianceAppliedDay` callers.

**Claim (source-verified).** `applicationDay` defaults to `filedDay` in the
handler, and `complianceAppliedDay` is read from `applied:` markers that only
`file_report` itself writes. A caller can therefore file `movement_records`
with an application day equal to today and be recorded on-time; the
requirement will not even appear in `complianceRequirements` until that marker
is written.

**Fix.** Either derive the application day from a persisted movement record
(`state.livestock` movement entries) or reject a caller `applicationDay` when
no state trigger exists; for a dynamic requirement with no state anchor,
don't surface it as a requirement at all.

**Positive regression.** A real persisted livestock movement sets the
application day, and a late `file_report(movement_records)` returns
`evaluation.state === 'late'` with the computed penalty.

**Negative regression.** A caller-supplied `applicationDay` cannot lower the
days-late calculation.

---

## F-38-6 — Low: `get_records_status.limit` does not control the returned slices

**Where:** `src/farmbench/tools/registry/records.ts#recordsToolEntries`
(`get_records_status` handler).

**Claim (source-verified).** `entries` is always `slice(-20)` and `due` is
already capped at `MAX_DUE_RECORD_ALERTS = 12` by `recordsDue` before the
handler's `limit` (up to 50) is applied. `limit` therefore cannot return more
than 12 due rows and never changes the entries slice.

**Fix.** In the handler, slice `entries` by `limit` (bounded 1..120) and use
either an uncapped due helper or document that `due` is capped at 12.

**Positive regression.** With 30 due rows, `get_records_status({limit: 30})`
returns 30 rows; `get_records_status({limit: 2})` returns 2.

**Negative regression.** A negative or non-integer `limit` is rejected or
clamped and never enlarges the payload past 120.

---

## F-38-7 — Medium: the evidenced persona edge has no marginal effect

**Where:** `src/farmbench/engine/scheduler/index.ts` (`recordCompletedWorkOrder`
loop); `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`;
`src/farmbench/engine/verification.ts#evaluateVerificationCheck`
(`loggedWorkOrderIdsFor` accepts machine rows).

**Claim (source-verified).** Every scheduler-completed recordable work order
immediately creates a machine log row; `recordsDue` is empty and coverage is
100 without any agent filing. `file_log_entry` therefore adds no coverage and
no cash/score effect for this persona; the only consumer of `filedByAgent` is
ecosystem-credit practice evidence (`evaluatePracticeEvidence`). The persona's
"evidence-first" edge is automated by the engine.

**Fix decision required (product):** either
(a) make the verification record check require `filedByAgent === true` (and
add a way to flag/confirm machine rows) so the agent's filing is the evidence
that counts, or
(b) scope the persona prompt to the mandatory compliance filings and audit
rework, and stop presenting manual logbook filing as a differentiated lever.

**Positive regression (option a).** With only a machine-filed row, a
`dig_check` returns `missing_record:plant`; after `file_log_entry` with the
bound `workOrderId`, a re-check passes.

**Negative regression (option a).** A hand-typed unbound action cannot clear
the check (already true: bound id is required).

---

## F-38-8 — Low: clean-audit credit settles only during a verification outcome

**Where:** `src/farmbench/engine/verification.ts#recordVerificationOutcome`.

**Claim (source-verified).** The 5,000c credit posts only inside
`recordVerificationOutcome`. If `auditReady` becomes true via a filing
(`file_log_entry`, `record_chain_audit`), no ledger entry is posted until a
further check is recorded. (Moot until F-38-1 is fixed, but the trigger is
non-obvious.)

**Fix.** Recompute and settle the credit in any state transition that can
change readiness (a shared `settleCleanAuditCredit(state, clock)` helper called
from `fileOperationsLog`, `recordChainAudit` and `recordVerificationOutcome`).

**Positive regression.** Filing the last missing log row when all other gates
are clean posts exactly one 5,000c entry.

**Negative regression.** A second call on the same settled year posts nothing
(`creditSettlementYearIndex` guard).

---

## F-38-9 — Info: prior finding M-38-1 is closed in source

**Where:** `src/farmbench/engine/operations-log.ts#allDueRecords`.

**Claim (source-verified).** The due check is
`entry.workOrderId === order.id && entry.action === order.operation`; no
action/target-only match remains, so one log entry cannot clear several work
orders. The prompt's "still open" note is stale.

**Fix.** None. Add the proposed regression test from
[03-gap-closure.md](03-gap-closure.md) to lock it.

---

## Severity summary

| ID | Severity | Title |
|---|---|---|
| F-38-1 | High | audit-readiness gate / clean-audit credit unreachable |
| F-38-2 | Medium | record-gap alerts lack enabling tool and ids |
| F-38-3 | Medium | `get_upcoming_obligations` omits compliance filing deadlines |
| F-38-4 | Medium | chain duty evidence not season/year-scoped |
| F-38-7 | Medium | persona logbook edge has no marginal effect (auto-filing) |
| F-38-5 | Low | `movement_records` legality is caller-supplied |
| F-38-6 | Low | `get_records_status.limit` does not control slices |
| F-38-8 | Low | clean-audit credit settles only on a verification outcome |
| F-38-9 | Info | prior M-38-1 is already closed in source |
