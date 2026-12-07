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

---

## Counts

Critical 0 · High 1 · Medium 1 · Low 2.
