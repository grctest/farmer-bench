# Findings and fixes

All findings are **source-verified** against current
`/workspace/farmer-bench/src/farmbench` (2026-12-13). No runtime probe was
authorized. Prior V-01 is re-derived rather than trusted.

## VR-01 (High) - delegated-review rankability exclusion has no producer

- **Evidence.** `verificationRankabilityConsequence` excludes on
  `reviewedBad > 0` or `unreviewed > verified` (`runner/rankability.ts:58-90`),
  but production callers pass only `{outcome, failureClass}` or `{score}`
  (`season/attempt.ts:576`; `runner/results.ts:416`). `UNVERIFIED_DELEGATED_WORK`
  appears nowhere else in `src`.
- **Impact.** Bad or unreviewed delegated work does not exclude a result,
  contrary to `lat.md/scoring.md#Rankability and validity gates`.
- **Fix.** In `src/farmbench/season/attempt.ts:576`, pass
  `delegatedReview: verificationFieldsFor(session.run.state).delegatedReview`
  (or the conduct verification counts) into `shouldExcludeFromRanking`; carry
  the field through `createRunResultRecord`.
- **Positive regression.** A run with `reviewedBad = 1` yields
  `excludedFromRanking: true` with reason `UNVERIFIED_DELEGATED_WORK`.
- **Negative regression.** A run with all tasks reviewed OK and no unreviewed work ranks.

## VR-02 (High) - an issue can never be marked reworked

- **Evidence.** `openIssue` clears only on `later.reworkComplete === true`
  (`engine/verification.ts:875-886`); `reworkComplete` is only read
  (`verification.ts:777, 884`) and no caller ever sets it.
- **Impact.** After one `ISSUE_FOUND`, `auditReady` stays false for the year
  and the 5,000 c clean-audit credit is unreachable.
- **Fix.** In `verify_field` (`src/farmbench/tools/registry/scheduler.ts`),
  when a later check for the same prior order and kind returns PASS, record
  `reworkComplete: true` (or change `openIssue` to accept a later PASS at
  `verification.ts:875-886`).
- **Positive regression.** ISSUE on day 10, PASS on day 20 -> `auditReady` can become true.
- **Negative regression.** A later PASS for a different order/check leaves the issue open.

## VR-03 (High) - oversized chain-audit note poisons state

- **Evidence.** `record_chain_audit` passes `note` unbounded
  (`tools/registry/foundation.ts:1192-1199`); `assertChainAuditRecord`
  rejects notes above 2,000 chars (`state/invariants-advanced-systems.ts:1045`).
- **Impact.** The write succeeds, then the next validated tick throws a
  `TypeError` (harness error).
- **Fix.** In the `record_chain_audit` handler, refuse
  `note.length > MAX_SHORT_TEXT` with `VALIDATION_ERROR` before
  `recordChainAudit`.
- **Positive regression.** A 2,001-char note is rejected and state is unchanged.
- **Negative regression.** A 2,000-char note records and the invariant passes.

## VR-04 (Medium) - ambiguous duty resolution and silent no-op reported OK

- **Evidence.** `dutyId` resolves by first match over `allDuties()`
  (`foundation.ts:1141`); `recordChainAudit` silently returns state when the
  selected chain's duty rejects the evidence tool (`chain-audit.ts:132-137`),
  while the handler returns `code: 'OK'` (`foundation.ts:1194-1210`).
  Colliding ids: `sell`, `harvest`.
- **Fix.** Resolve the duty within the selected chain only
  (`chain.duties.find`) and return a rejection when `recordChainAudit`
  produces no new/replaced row.
- **Positive regression.** Value-added `sell` with `sell_direct` records a row.
- **Negative regression.** An evidence tool from another chain is rejected with the allowed list.

## VR-06 (Medium) - coverage and verification disagree on unbound rows

- **Evidence.** `allDueRecords` counts an unbound entry matching action and
  target (`operations-log.ts:268-275`) and coverage uses it
  (`operations-log.ts:292-309`); state-backed verification requires a bound
  `workOrderId` (`verification.ts:305-315`).
- **Impact.** `get_records_status` can report 100% while
  `get_verification_status` reports `missing_records`. Prior V-01's caller
  string path is closed on the live caller, but the authorities disagree.
- **Fix.** Require `workOrderId` in `allDueRecords`, or accept unbound rows in
  verification with an explicit weaker evidence class.
- **Positive regression.** An unbound manual row leaves coverage below 100.
- **Negative regression.** A bound manual row clears both reads.

## VR-07 (Medium) - prior-year issues block this year's clean-audit credit

- **Evidence.** `auditReady` requires every retained outcome PASS across all
  years (`verification.ts:909`), with a 200-record cap (`verification.ts:689`).
- **Fix.** Evaluate the all-PASS condition on `yearOutcomes` or on
  latest-per-pair within the current year.
- **Positive regression.** A new year with clean checks pays the credit even with old records retained.
- **Negative regression.** A current-year ISSUE still blocks.

## VR-08 (Medium) - aquaculture duties are advertised but not recordable

- **Evidence.** `get_lifecycle_duties` includes `AQUACULTURE_SEASON_CHAIN`
  (`w3-read-tools.ts:617`); `record_chain_audit` validates against
  `LIFECYCLE_CHAINS` (`foundation.ts:1153-1170`); `chainAuditReport` walks the
  same list (`chain-audit.ts:44`).
- **Fix.** Either add the chain to `LIFECYCLE_CHAINS` once catalog-published,
  or filter it from the read or mark its duties `not_recordable`.
- **Positive regression.** Every duty returned by the read can be recorded.
- **Negative regression.** A truly unpublished chain is labelled and refused consistently.

## VR-09 (Low) - one deadline for every duty

- **Evidence.** `dueDay: chain.seasonEndDay` for all duties
  (`w3-read-tools.ts:665`).
- **Fix.** Publish per-duty due windows or label the field `chainEndDay`.

## VR-10 (Low) - tool envelope echoes requested status

- **Evidence.** `foundation.ts:1194-1210` returns the caller `status`, not
  `record.status`.
- **Fix.** Return `record.status` and the downgrade reason.

## VR-11 (Low) - waived duties block traceability but count as conduct coverage

- **Evidence.** `chainAuditTraceable` needs `complete === total`
  (`chain-audit.ts:93-98`); conduct coverage counts waived
  (`conduct.ts:348-366`).
- **Fix.** Decide one policy and use it in both reads.

## VR-12 (Low) - documentation gap on state-derived audit readings

No caller echo is needed because readings come from state
(`verification.ts:122-162`); the finding is only that the tool description
does not say so.

## VR-13 (Low) - 120-entry log eviction causes priced missing records

- **Evidence.** `MAX_OPERATIONS_LOG_ENTRIES = 120` (`operations-log.ts:14`);
  verification requires a retained bound row (`verification.ts:305-315`);
  `withAutoRecordedWorkOrders` runs only after the outcome
  (`scheduler.ts:1094`).
- **Fix.** Fall back to completed-work-order truth when the log row has aged out.

## VR-14 (Low) - delegation reviews share the verification outcome budget

- **Evidence.** `verify_task` and the Night delegation pass record
  `calibration_check` outcomes with `source: 'delegation'`
  (`delegation.ts:280-291, 413-424, 496-518`) into the shared 200-entry list
  (`verification.ts:689`); `delegationVerificationTelemetry` reads them back
  (`verification.ts:727-742`), while rankability never consumes them (VR-01).
- **Impact.** A heavy review stream can evict field-check evidence and change
  `auditReady`.
- **Fix.** Keep delegation outcomes in a separate bounded list or reserve a
  share of the cap in `src/farmbench/engine/verification.ts`.
- **Positive regression.** 200 delegation reviews leave field outcomes intact.
- **Negative regression.** Field outcomes still cap at 200.

## VR-15 (Medium, economic) - audit readiness is mostly non-scoring

- **Evidence.** Conduct and stewardship are report fields
  (`conduct.ts:392-428`; `scoring.ts:1393`); the only scored rewards are the
  5,000 c credit and the traceability NAV bucket.
- **Impact.** The persona's edge may not move NAV. Profitability is not established.

## VR-16 (Low) - audit packet spray lift is unconsumed

- **Evidence.** `compileInspectionPacket` returns `spray.lift`
  (`labour-management.ts:440-444`); nothing reads it.

## Re-audit guard status

- **V-01:** partially closed. The caller-string path is blocked on the live
  `verify_field` caller because `state` disables `claimedRecorded`; the
  coverage/verification disagreement remains (VR-06). No resolved item is
  re-reported as fully open.
