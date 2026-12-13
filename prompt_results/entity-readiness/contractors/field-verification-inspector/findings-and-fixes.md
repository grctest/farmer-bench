# Field verification inspector - findings and fixes

Severity: Critical / High / Medium / Low. All findings are source-verified; none is runtime-probed. Fixes are proposals; no source was modified.

## VER-01 (High) - `calibration_check` can never detect an overdue calibration

Evidence:
- `src/farmbench/engine/verification.ts#calibrationKindForCheck:49-62` returns a kind for dig/stand (planter), coverage/spray (sprayer), loss/bin (combine) and **null** for `calibration_check`.
- The `verify_field` handler derives `calibrationOverdue` only when `calibrationKind !== null` (`registry/scheduler.ts`, the `calibrationOverdue:` expression), and `verificationResourcesForOrder` also returns none for a null kind (`verification.ts:192-210`).
- `evaluateVerificationCheck` case `calibration_check` (`verification.ts:469-477`) pushes a reason only when `input.calibrationOverdue === true`.

Impact: the advertised `calibration_check` kind always passes (it can only report `worn_machine` if a machine with condition < 50 is supplied). An overdue planter/sprayer/combine calibration is never found by the check that exists to find it. This is an advertised capability that is dead.

Fix: give `calibration_check` its own calibration regime (e.g. require a `calibrationKind` argument validated against the machine's `calibrationDays`), or map it to the machine's most-overdue regime in `calibrationKindForCheck`, and evaluate `calibrationOverdue` from state.

Regression scenarios:
- Positive: a combine with an overdue combine calibration -> `calibration_check` returns ISSUE_FOUND with `combine_uncalibrated`.
- Negative: a freshly calibrated machine -> PASS with no reasons.

## VER-02 (High) - An ISSUE_FOUND can never be cleared in-year

Evidence:
- `verification.ts#verificationFieldsFor:875-886` keeps `openIssue` true unless a later record for the same `workOrderId`/`checkKind` has `reworkComplete === true`.
- `recordVerificationOutcome:757-785` writes `reworkComplete` only when `outcome.reworkComplete === true`, and grep of `src/farmbench` shows no caller ever passes that (the verify tool passes the `evaluateVerificationCheck` outcome, which never sets it).
- A later PASS record does not satisfy the condition (it requires `reworkComplete`).

Impact: one ISSUE_FOUND blocks `auditReady` for the rest of the year, so the 5,000c clean-audit credit becomes unreachable even when the rework is done and a recheck passes. The claimed H-1 resolution is only half implemented: the clearing condition exists, the writer does not.

Fix: clear the issue when a later record for the same work order and check kind has `finding: 'PASS'`, or add a rework-completion action that records `reworkComplete: true` after the follow-up order completes. Keep one authority in `verificationFieldsFor`.

Regression scenarios:
- Positive: issue on day 10, rework, passing recheck on day 20 -> `auditReady` can become true.
- Negative: issue with no recheck -> still open.

## VER-03 (Medium) - Verification idempotency is per-day

Evidence:
- `verification.ts#verificationKey:694-701` includes `yearIndex` and `day`; `verificationOutcomeFor:704-718` looks up exactly that key.
- `verify_field` (`registry/scheduler.ts` handler) refuses only an exact same-day duplicate (`duplicate: true`) and otherwise re-runs; each ISSUE_FOUND posts downstream costs again (`FEED_RATION_CORRECTION` 1,500c, `CALIBRATION_FIX` 5,000c, bin spoilage 5% of lot value, missing-record pricing).

Impact: repeating the same check on the same prior order on later days stacks charges and rework hours for the same underlying issue.

Fix: make the execution key `(workOrderId, checkKind, yearIndex)` for idempotency, or make downstream costs once-keyed per issue.

Regression scenarios:
- Positive: run the same failed feed audit twice on different days -> one ration-correction charge.
- Negative: a genuinely new issue on a new work order still prices once.

## VER-04 (Low) - Clean-audit credit is once per run, not once per year

Evidence: `recordVerificationOutcome:796-837` uses `settled = previous?.creditSettlementYearIndex !== undefined` and never compares it to `state.clock.yearIndex`; the field comment calls it "Year of the one settled clean-audit payment". `scoring.ts:731-735` counts `traceabilityCreditCents` only when the settlement year is defined.

Impact: a second season cannot earn the credit, even though the field stores a year and the prompt asks about year-boundary persistence. Either the field is misnamed or the check is missing a year comparison.

Fix: if the intent is annual, compare `creditSettlementYearIndex !== state.clock.yearIndex`; if one-per-run, rename the field and document it.

Regression scenarios:
- Positive (annual intent): clean audit in year 0 and year 1 -> two credits.
- Negative (one-per-run intent): a second clean audit in the same run -> no second post.

## VER-05 (Low) - Rework hours are a flat 1

Evidence: `evaluateVerificationCheck:583-587` returns `reworkHours: reasons.length === 0 ? 0 : 1`, regardless of how many reasons or their severity. `verificationFieldsFor` sums them.

Impact: the rework-hours signal carries no information beyond "something failed" and is not bound to the asset beyond the record's work order id.

Fix: scale by reason class (e.g. per downstream response) or document the flat provisional rate.

Regression scenarios:
- Positive: a worn-machine + pressure-out-of-range check reports more rework than a single minor reason.
- Negative: a clean check reports 0.

## VER-06 (Low) - Standalone audits fabricate a capacity bypass with no inspector identity

Evidence: `registry/scheduler.ts` standalone branch reserves a work order with `reserveWorkOrder(verify, 'STANDALONE-AUDIT', operatorId)` and completes it without `activateOperationWorkOrder` capacity checks. There is no named inspector or bookable capacity.

Impact: by design for feed audits and calibration checks, but it means the "service" is a synthetic work order; an agent cannot see who performed the audit or what capacity it consumed.

Fix: document the synthetic resource in the tool result, or add a descriptor identity similar to `INSURANCE_ADJUSTER_SERVICE`.

Regression scenarios:
- Positive: a standalone audit result names its basis and does not consume a machine.
- Negative: a field check still goes through capacity allocation.

## VER-07 (Low) - No dedicated verification invariant

Evidence: `engine/state/invariants.ts` and its modules have ledger/general checks; no assertion validates verification outcomes, credit settlement, or `reworkComplete` consistency.

Impact: corrupt verification state (e.g. credit posted without a settlement year) would only be caught by tests.

Fix: add an invariant - outcomes bounded, keys unique, credit cents in {0, 5000}, settlement year <= clock year when set.

Regression scenarios:
- Positive: crafted state with a credit but no settlement year fails.
- Negative: a normal settled credit passes.
