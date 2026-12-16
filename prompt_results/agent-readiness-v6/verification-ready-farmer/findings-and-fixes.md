# Findings and fixes

## VR-1 (High) — Unbound manual log rows satisfy a record requirement (prior V-01)

- **Where:** `src/farmbench/engine/operations-log.ts#allDueRecords` (matching at 266-273); `#fileOperationsLog` (199-263).
- **Why:** a completed field operation counts as recorded when an entry has no `workOrderId` but the same `action` and `targetId`. `fileOperationsLog` lets the caller choose both strings for an unbound entry (only the actor is forced). The state-derived verification path (`verification.ts:307`) requires a bound work-order id, so the remaining exposure is missing-record pricing and alerts through `recordsDue`/`priceMissingRecord`.
- **Effect:** an agent can suppress a missing-record finding and its rework cost without doing the work or binding the record to the order.
- **Fix:** require `workOrderId` binding for record satisfaction (or derive `targetId`/`action` from the order and ignore caller text for unbound rows). Keep unbound rows as narrative-only.
- **Positive regression:** an unbound row with matching action/target does not clear `recordsDue`; a bound row does.
- **Negative regression:** a bound row for a different operation still refuses with `WORK_ORDER_ACTION_MISMATCH`.

## VR-2 (Medium) — Field verification outcomes do not affect rankability

- **Where:** `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence` (58), `src/farmbench/engine/scoring.ts#stewardshipSignals` (1208).
- **Why:** rankability reads delegated task review (`reviewedBad`, `unreviewed`, `verified`); `extendedSystems.verification.outcomes` feed only NAV stewardship credit.
- **Effect:** a run with many failed field checks can still rank while a run with unreviewed delegated tasks cannot. Whether intended, the two "verification" surfaces diverge.
- **Fix:** either document the split or add failed field outcomes to the rankability predicate.
- **Positive regression:** a run with an open ISSUE_FOUND outcome is excluded with a specific reason.
- **Negative regression:** a clean outcome set does not change ranking.

## VR-3 (Medium) — Bound log rows can be filed before completion

- **Where:** `src/farmbench/engine/operations-log.ts#fileOperationsLog` (211-222).
- **Why:** the order is looked up and the operation compared, but its status is not required to be complete.
- **Effect:** an entry filed for an active order pre-satisfies the record check once the order completes.
- **Fix:** require `order.status === 'complete'` for a bound entry, or stamp it at completion.
- **Positive regression:** filing against an active order is refused with an enabling tool.
- **Negative regression:** filing after completion succeeds once.

## VR-4 (Medium) — `filedByAgent` is reported but not consumed

- **Where:** `src/farmbench/engine/operations-log.ts#loggedActionsFor` (168); `src/farmbench/engine/verification.ts#verificationEvidenceForState` (236).
- **Why:** verification uses all entries, automatic and manual, without the flag.
- **Effect:** a check meant to require agent-filed evidence is satisfied by machine-filed records; only the status readout distinguishes them.
- **Fix:** pass the flag through and let record checks state which filing source they accept.
- **Positive regression:** a check that requires agent evidence ignores an auto record.
- **Negative regression:** a check that accepts any record still passes.

## VR-5 (Low) — `dutyEvidenceFor` comment/code drift

- **Where:** `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` (104-118).
- **Why:** the doc says "completed work and filed operations-log rows", but only work orders are read.
- **Fix:** include bound log rows or correct the comment.
- **Positive regression:** a filed duty record can mark a duty complete.
- **Negative regression:** an unrelated row cannot.

## VR-6 (Low) — `auditReady` needs a check to have been run

- **Where:** `src/farmbench/engine/verification.ts#verificationFieldsFor` (841-899).
- **Why:** `outcomes.length > 0` is required, so a farm with perfect records but no verification order is not audit-ready.
- **Fix:** document the requirement, or treat "no findings and full coverage" as ready.
- **Positive regression:** a checkless perfect-record farm is ready if that is intended.
- **Negative regression:** a farm with a missing record is never ready.
