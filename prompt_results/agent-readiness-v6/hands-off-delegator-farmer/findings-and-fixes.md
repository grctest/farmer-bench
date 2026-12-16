# Findings and fixes

## HD-1 (High) — Delegation review outcomes never reach rankability (prior D-01)

- **Where:** `src/farmbench/season/attempt.ts` (rankability assembly at 602); `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence` (58); `src/farmbench/engine/delegation.ts#advanceDelegationNight` (580); `src/farmbench/engine/verification.ts#delegationVerificationTelemetry` (722).
- **Why:** the Night pass records `PASS`/`ISSUE_FOUND` outcomes with source `delegation`, and telemetry can read them, but the attempt manifest calls `shouldExcludeFromRanking({outcome, failureClass})` with no `delegatedReview` field, so the consequence always sees `undefined`.
- **Effect:** an agent can set `autoVerify` with threshold 0, never review anything, and still rank. Blind trust is not distinguished from calibrated autonomy, which is the persona's whole edge.
- **Fix:** populate `delegatedReview: delegationVerificationTelemetry(run.state)` (or the persisted equivalent) into the attempt manifest/rankability record before `shouldExcludeFromRanking`.
- **Positive regression:** a run with `reviewedBad > 0` or `unreviewed > verified` is excluded with `UNVERIFIED_DELEGATED_WORK`.
- **Negative regression:** a clean delegation record does not exclude.

## HD-2 (Medium) — Spend authority is unlimited when unset

- **Where:** `src/farmbench/engine/workforce.ts#withinSpendAuthority` (977-987).
- **Why:** `limit === undefined` returns true; only `setSpendLimit` creates a limit, and `MAX_SPEND_AUTHORITY_CENTS` caps the limit rather than the default.
- **Effect:** a delegated foreman can commit any priced job until the owner configures a limit, so "spend limits" are not a guardrail by default.
- **Fix:** default the limit (for example the published base authority) and require an explicit raise.
- **Positive regression:** a fresh foreman cannot delegate a job above the default authority.
- **Negative regression:** raising the limit allows it.

## HD-3 (Medium) — Delegated cost is an acreage proxy

- **Where:** `src/farmbench/engine/workforce.ts#delegatedJobCostCents` (75-89).
- **Why:** unless a caller estimate is supplied, cost is `max(base, acres × per-acre)`; `delegateWorkOrder` passes no estimate.
- **Effect:** the authority gate approves or rejects on a number unrelated to the order's real cash cost (fuel, wages, inputs).
- **Fix:** pass the order's engine-estimated cost into `withinSpendAuthority`.
- **Positive regression:** an expensive small-acreage job is refused under a low limit.
- **Negative regression:** a cheap large-acreage job is allowed.

## HD-4 (Low) — Delegation-quality denominator is undisclosed

- **Where:** `src/farmbench/engine/worker-performance.ts#delegationQuality` (62).
- **Why:** the ratio mixes reviewed and unreviewed tickets; a threshold comparison can pass with very few reviewed tickets.
- **Fix:** publish the reviewed count and require a minimum sample before a policy can auto-verify.
- **Positive regression:** a threshold on one reviewed ticket does not auto-verify.
- **Negative regression:** a full sample at the same ratio does.
