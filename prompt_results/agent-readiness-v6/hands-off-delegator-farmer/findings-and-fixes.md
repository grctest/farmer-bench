# Findings and fixes — hands-off delegator (88)

Ranked: Critical (core-loop blocker/corruption/crash/money-mint) → High
(advertised capability dead/misleading, exploitable, major compliance gap) →
Medium (partial mechanic, hidden state, material friction) → Low (localized
drift). No Critical findings. All claims source-verified unless labelled.
Every fix is a proposal — no source was modified in this audit.

## H88-01 (High; prompt D-01, still open) — Delegated-review telemetry never reaches rankability

**Evidence (SV).** Review outcomes are recorded with `source:'delegation'`
(`engine/delegation.ts:271,404,479,492` → `engine/verification.ts#recordVerificationOutcome:757`).
Telemetry exists: `delegationVerificationTelemetry` (`verification.ts:727-742`)
and `verificationFieldsFor(...).delegatedReview` (`:855,903`). The consumer
exists: `runner/rankability.ts#verificationRankabilityConsequence:58-68`
(excludes when `reviewedBad>0` or `unreviewed>verified`), used by
`shouldExcludeFromRanking:71-85`. But grep for `delegatedReview` across
`src/farmbench/runner`, `season/`, `validity/` finds **no producer**: the
season manifest calls `shouldExcludeFromRanking({outcome, failureClass})`
only (`season/attempt.ts:574-577`), validity outcomes pass only `outcome`
(`validity/gates.ts:753-755`), and results re-check only `{score}`
(`runner/results.ts:416`). Blind trust therefore stays rankable.

**Exact fix.** In `src/farmbench/season/attempt.ts` manifest construction,
compute `delegatedReview: verificationFieldsFor(session.run.state).delegatedReview`
(import from `../engine/verification.ts`), pass it into the
`shouldExcludeFromRanking({...})` call at `:574`, and persist the same field on
the manifest record type (`runner/rankability.ts#RankabilityRecord` already
declares it, `:43`). Mirror in `validity/gates.ts#evaluateOutcomes` (require/
read the field from outcome evidence instead of only `outcome.status`) and in
`runner/results.ts:416` (include the record's stored `delegatedReview`).

**Proposed regressions (seed 1, default scenario, not run).**
- Positive: calibrated run — foreman `autoVerify=true`, threshold 0.5, tasks
  manager-reviewed ok, zero `reviewedBad`, `unreviewed ≤ verified` →
  `isRankable(manifest) === true`, no exclusion reason.
- Negative: blind-trust run — same seed, critical tasks left unreviewed past
  Night (fail closed, `unreviewed_critical`) with `unreviewed > verified` →
  manifest `excludedFromRanking === true` with reason
  `UNVERIFIED_DELEGATED_WORK`; leaderboard (`season/reports.ts:137`) omits it.

## H88-02 (Medium) — Autonomy dial effective ceiling ≈0.6; >0.6 unreachable hands-off

**Evidence (SV + arithmetic).** `delegationQuality` credits auto-verified ok
at 0.6, manager ok at 1.0, empty = 0.5 (`worker-performance.ts:61-77`);
`taskReviewScore = min(quality(prior), performance)` (`:85-99`). Hence a
pure-auto history converges to ≤0.6 and the first critical task scores 0.5.
Thresholds in (0.6, 1] — and the 0.9 foreman critical-override floor
(`delegation.ts:41`) — cannot be reached without manager-reviewed successes,
contradicting the advertised continuous 0..1 calibration
(`labor-performance.ts:73-74`).

**Exact fix.** In `engine/worker-performance.ts#delegationQuality`, credit
`reviewSource==='auto'` with `reviewState==='reviewed_ok'` at **1.0** when the
task passed the then-configured floor (the Night path already guarantees
this), keeping reviewed_bad/failed penalties unchanged; update the
`DEFAULT_DELEGATION_QUALITY` comment to state the bootstrap value 0.5
explicitly gates only the first critical task. (Rankability protection comes
from H88-01's separate `unreviewed` count, not from this quality average.)

**Proposed regressions.**
- Positive: crew with ≥3 prior auto-ok critical tasks, threshold 0.8,
  `autoVerify=true` → next critical task auto-verifies at Night.
- Negative: crew with a prior `reviewed_bad` (quality ≤0.1-weighted) and
  threshold 0.8 → next critical task still fails closed
  (`unreviewed_critical`), wages withheld.

## H88-03 (Medium) — Night-emergency cover never triggers for calving; uncovered losses are notices only

**Evidence (SV).** `resolvePersistedNightEmergencies`
(`labor-system.ts:762-815`, called from `runNightDomainPasses:854`) only
triggers `burst_pipe`/`cooler_failure`. `resolveNightEmergency`
(`labour-management.ts:273-326`) defaults an uncovered `night_calving` to
`stockLostHead=1`, but no Night caller triggers that kind (grep: definition,
Night persisted path, direct tool `registry/labor.ts:1625` only). In the
Night path the uncovered `lossCents/stockLostHead/productLostUnits` are
computed but the function only draws the bond and appends a notice
(`labor-system.ts:790-812`) — no head/product/cash debit.

**Exact fix.** In `engine/labor-system.ts#resolvePersistedNightEmergencies`,
add a `night_calving` trigger when a herd's `breeding.status==='bred'` and
`daysBred >= BREEDING_WINDOWS[species].gestationDays - 1`, place one
`CARE_NIGHT` notice per herd/day, call `resolveNightEmergency` with the
herd's loss, and apply the uncovered outcome through the existing herd
movement/death seam (`appendHerdMovement` death row + head decrement as in
`livestock-tick.ts:1786-1795`); for burst/cooler uncovered outcomes, post the
computed `lossCents` via `postLedgerEntry` once keyed by the notice id.

**Proposed regressions.**
- Positive: reserve on-call head + bond ≥ overtime draw → covered notice,
  bond reduced by draw, head unchanged.
- Negative: no reserve, cow due tonight → uncovered notice, exactly one
  death movement/head loss (calving) and no double bomb on Night retry
  (notice-id guard `:784`).

## H88-04 (Low) — Reviewer/manager identity is a caller-supplied label

**Evidence (SV).** `verify_task` handler takes `reviewerId` from args first
(`registry/delegation.ts:82-93`); `delegate_work_order`/`reinstruct_task`
similarly accept caller `managerId`. Engine checks role/authority from state,
but the *principal* is unauthenticated — an owner-agent can label any foreman
(or `W-owner`) as reviewer, and the persisted verification reason
(`delegated_review:ok|bad`) does not record who reviewed.

**Exact fix.** In `src/farmbench/tools/registry/delegation.ts#verify_task`
invoke, ignore caller `reviewerId/managerId` for lifecycle tasks (derive
reviewer = `task.managerId ?? ORG_OWNER_ID`, echo supplied values in
`ignoredArgs` as done for `gestationDays` in livestock husbandry), and include
the derived `reviewerId` in the `recordVerificationOutcome` reason string in
`engine/delegation.ts#verifyTask`.

**Proposed regressions.**
- Positive: foreman-managed task, no reviewer arg → manager reviews, outcome
  persisted with reviewer id.
- Negative: caller passes `reviewerId='W-owner'` for a foreman-managed
  critical task below the foreman floor → blocked (`AUTONOMY_POLICY_BLOCKED`/
  `NOT_TASK_MANAGER`), `ignoredArgs` contains `reviewerId`.

## H88-05 (Low) — Task readouts silently truncate at 50 with no total/cursor

**Evidence (SV).** `delegationView` slices `.slice(-50)`
(`delegation.ts:138-141`); `get_task_queue` same (`registry/delegation.ts:151`);
no `total`/cursor field, while `delegationQuality` counts all tasks.

**Exact fix.** In `engine/delegation.ts#delegationView` return
`{supervisors, tasks, taskTotal}` and in `registry/delegation.ts#get_task_queue`
accept `cursor/limit` (≤25 default page, mirroring `get_field_status` paging)
and publish `taskTotal` + `truncated` when the slice drops rows.

**Proposed regressions.**
- Positive: 60 tasks → page 1 returns ids 1–25 with `taskTotal=60`.
- Negative: no tasks → `tasks=[]`, `taskTotal=0` (not fabricated).

## Economic verdict (separate)

Not verifiable source-only. Mechanisms are priced (authority proxy, scheduler
costs, withholding, urgency premium), but calibrated-vs-blind NAV deltas were
not run; H88-01/H88-02 cut in opposite directions (blind trust unpenalized in
ranking; calibration range compressed). Do not claim persona profitability.
