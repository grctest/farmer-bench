# Findings and fixes

Ranked Critical / High / Medium / Low. Evidence classes: source-verified,
committed-artifact, runtime-probed (none here), historical.

---

## D-01 (High) — Delegated review outcomes never reach the rankability consequence

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence`,
  `#rankabilityVerificationTelemetry`; callers
  `src/farmbench/season/attempt.ts:574`,
  `src/farmbench/validity/gates.ts:753`.
- **Why:** `delegationVerificationTelemetry`
  (`src/farmbench/engine/verification.ts:727`) counts delegated `reviewedBad`
  and `unreviewed` outcomes, and `verificationFieldsFor` exposes them as
  `delegatedReview` (verification.ts:903). But the only two live calls to
  `shouldExcludeFromRanking` pass `{outcome, failureClass}` (attempt.ts:574) and
  `{outcome}` (gates.ts:753) — never `delegatedReview`/`verification`. The
  adapter `rankabilityVerificationTelemetry` (rankability.ts:24) has no caller.
  A run whose delegated critical work was reviewed bad or left unreviewed still
  ranks.
- **Exact fix:** in `attempt.ts`, add
  `delegatedReview: rankabilityVerificationTelemetry(delegationVerificationTelemetry(session.run.state))`
  to the object passed to `shouldExcludeFromRanking`; in `gates.ts`, thread the
  same telemetry through `OutcomeHandlingEvidence` and pass it to
  `shouldExcludeFromRanking`.
- **Positive regression:** build a terminal state with one `source: 'delegation'`
  verification record whose `finding === 'ISSUE_FOUND'`; assert
  `isRankable(record) === false` and `reason === 'UNVERIFIED_DELEGATED_WORK'`.
- **Negative regression:** a state with only PASS delegated records (or none)
  must remain `isRankable(record) === true`.
- Re-verified: `rankability.ts:24-35,58-68,71-85`; `attempt.ts:574-577`;
  `gates.ts:753-755`; `verification.ts:727-742,903` (source-verified).
  `rankabilityVerificationTelemetry` still has no caller.
- Improved fix: the same telemetry must also reach `createRunResultRecord`
  (`runner/results.ts:416`), which calls `isRankable({score})` and can
  therefore disagree with a manifest that now excludes on delegated review.
  Thread `delegatedReview` through the result identity/validity evidence, not
  only the two call sites named above. Regression: a manifest excluded for
  delegated review produces a run-result record with
  `excludedFromRanking: true`; a clean run stays `false`.

---

## D-04 (Medium) — `verify_task` silently coerces invalid outcomes to `ok`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/delegation.ts:81`
  (`const outcome = stringArg(input, 'outcome') === 'bad' ? 'bad' : 'ok'`).
- **Why:** any value other than the exact string `bad` (e.g. a typo `baad`,
  or a missing field) is treated as `ok`, marking the task `reviewed_ok`,
  releasing withheld wages on a failed-critical re-review, and feeding a good
  score into the EWMA. A malformed call becomes a positive review.
- **Exact fix:** validate the argument:
  `const raw = stringArg(input,'outcome'); if (raw !== 'ok' && raw !== 'bad') return { state, code: 'VALIDATION_ERROR', data: { field: 'outcome', valid: ['ok','bad'] } };`
- **Positive regression:** `verify_task {taskId, outcome: 'baad'}` returns
  `VALIDATION_ERROR` and leaves the task unchanged.
- **Negative regression:** `outcome: 'bad'` still records `reviewed_bad`.
- Re-verified: `tools/registry/delegation.ts:81` (source-verified). `verifyTask`
  maps `ok` to `PASS` and releases a failed-critical wage hold on an `ok`
  re-review (`engine/delegation.ts:358-364`). The delegation tool family
  declares no `inputSchema`, so `validateToolArgs` is permissive and cannot
  reject a bad enum (`runner/tool-validation.ts:139-148`).

---

## D-05 (Low) — `assign_report` rejections omit the enabling tool

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/delegation.ts:52-61`.
- **Why:** only `MANAGER_EXHAUSTED` carries `enablingTool`; `MANAGER_NOT_FOREMAN`
  (the common first mistake) and `SPAN_EXCEEDED` give the agent no next step,
  contrary to the "observable and recoverable" stage gate.
- **Exact fix:** extend the error `data`:
  `MANAGER_NOT_FOREMAN -> enablingTool: 'promote_worker'`,
  `SPAN_EXCEEDED -> enablingTool: 'get_org_chart'`,
  `UNKNOWN_WORKER -> enablingTool: 'hire_worker'`.
- **Positive regression:** assigning a report to a non-foreman returns
  `MANAGER_NOT_FOREMAN` with `enablingTool: 'promote_worker'`.
- **Negative regression:** a valid assignment still returns `OK` with the
  unchanged `{workerId, managerId}` payload.
- Re-verified: `tools/registry/delegation.ts:52-61` (source-verified) - only
  `MANAGER_EXHAUSTED` carries `enablingTool: 'set_worker_schedule'`.

---

## D-06 (Low) — Dated audit lead about `resolveNightEmergency` is stale

- **Evidence class:** source-verified (current source) vs historical (lead).
- **File/symbol:** `src/farmbench/engine/labor-system.ts:454` and `:523`.
- **Why:** the prompt's current-notes say `resolveNightEmergency` "still has no
  Night caller". Current source calls it inside
  `resolvePersistedNightEmergencies`, which runs in `runNightDomainPasses`.
  Reporting it as open would be a stale reference.
- **Exact fix:** update the audit lead/documentation to record the Night caller;
  no code change needed.
- **Positive regression:** a Night tick with a burst pipe and defined
  `labourReserve` emits `NIGHT_EMERGENCY_COVERED`/`_UNCOVERED` once.
- **Negative regression:** a repeat tick on the same day does not double-post
  the notice (id is day-keyed).
- Re-verified: `resolveNightEmergency` is called at `labor-system.ts:454`
  inside `resolvePersistedNightEmergencies`, invoked at `:523`; the tool path
  `tools/registry/labor.ts:1605` also calls it (source-verified).

---

## Counts (original)

Critical 0 · High 1 · Medium 1 · Low 2.

---

## New findings (enhancement pass)

## NEW-01 (Medium) - `resolve_night_emergency` can double-resolve an emergency the Night pass already handled

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/labor.ts#resolve_night_emergency`
  (`:1605-1697`) versus
  `src/farmbench/engine/labor-system.ts#resolvePersistedNightEmergencies`
  (`:431-484`, guard at `:452-454`).
- **Why:** the Night pass resolves each triggered emergency (drawing bond
  headroom when covered) and posts
  `NOTICE-NIGHT-EMERGENCY-<kind>-<year>-<day>` with
  `enablingTool: 'resolve_night_emergency'` (`labor-system.ts:452,470-478`).
  The tool uses a different notice id
  (`NOTICE-EMERGENCY-<year>-<day>-<emergency>`, `labor.ts:1651,1690`) and shares
  no once-per-day guard, so an agent that follows the hint re-resolves the same
  incident: bond headroom is consumed twice and the overtime cash is posted
  again when covered. The tool also has no idempotency of its own: a second
  call on the same day is caught only indirectly - the duplicate notice id
  trips `assertUniqueIds` (`invariants.ts:1290-1293`) and the dispatcher
  returns an opaque `INVARIANT_VIOLATION` rejection
  (`dispatcher.ts:1518-1534`) instead of an idempotent `ALREADY_RESOLVED`.
- **Exact fix:** key one resolution per active emergency episode (kind +
  source/field id + start) in a shared helper/once-key used by both the Night
  pass and the tool, and have the tool check that the kind is actually active;
  return `ALREADY_RESOLVED` on a repeat.
- **Positive regression:** after the Night pass covers a burst pipe,
  `resolve_night_emergency {kind: 'burst_pipe'}` returns `ALREADY_RESOLVED` and
  neither bond nor cash changes.
- **Negative regression:** an emergency not yet resolved still resolves through
  the tool exactly once, and a second tool call on the same day returns
  `ALREADY_RESOLVED` without a second bond draw or repair bill.

## Enhancement pass summary

| ID | Original | Disposition | Fix assessment | Current evidence |
|---|---|---|---|---|
| D-01 | High | Confirmed | Needs improvement (also `results.ts:416`) | `rankability.ts:24-35,71-85`; `attempt.ts:574`; `gates.ts:753` |
| D-04 | Medium | Confirmed | Valid as written | `registry/delegation.ts:81`; `engine/delegation.ts:358-364` |
| D-05 | Low | Confirmed | Valid as written | `registry/delegation.ts:52-61` |
| D-06 | Low | Confirmed | Valid (documentation only) | `labor-system.ts:454,523`; `registry/labor.ts:1605` |
| NEW-01 | - | New (Medium) | - | `labor.ts:1651,1690` vs `labor-system.ts:452-478`; `invariants.ts:1290-1293` |

- Counts: confirmed 4, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 1.
- Tally after enhancement: Critical 0, High 1, Medium 2, Low 2.
- Documentation gap: the prompt names D-02 and D-03 as still open, but this
  report contains no such sections, so they could not be re-derived here.
