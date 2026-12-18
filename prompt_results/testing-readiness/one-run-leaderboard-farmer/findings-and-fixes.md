# Findings and fixes - one-run leaderboard farmer

Severity-ranked. No gate weakened, no fixture edited. Evidence classes:
`source-verified`, `runtime-probed`, `historical`.

## F1 - MEDIUM: a board entry without a valid `runCount` is ignored, so V10 can pass on a malformed board

- **Evidence:** `runtime-probed` + `source-verified`.
- **Where:** `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount`
  (`publish-gate.ts:193-209`, especially `201-207`).
- **Why it matters:** the helper collects only entries whose `runCount` is a
  safe integer and takes their minimum; an entry with a missing, string,
  fractional or unsafe count contributes nothing. A board
  `[{runCount: 10}, {}]` with evidence `rankedAttemptCount: 10` made V10 pass
  (`rankedAttempts=10; minimum=5; smallRankedSample=false; recomputed=match`).
  The smallest-run floor is only as trustworthy as the board parser, and a
  one-run entry that lost its count field is exactly the case the gate should
  refuse. `runCount` is also not checked for duplicates or model identity;
  the board is trusted as a list.
- **Fix:** when the board has at least one entry, treat a missing or invalid
  `runCount` as `0` (fail closed), or reject the board with a named error.
  Optionally require every entry to carry a non-empty model key and a
  non-negative safe-integer count, and take the minimum per model.
- **Regression scenario:** positive - `[{runCount:10},{}]` fails V10 with
  `rankedAttempts=0`; negative - `[{runCount:10},{runCount:5}]` still passes at
  exactly 5.

## F2 - INFO: V10 stays conditional in `MANDATORY_GATE_IDS`

- **Evidence:** `source-verified` (`gates.ts:325-336`, `576-586`;
  `publish-gate.ts:171-183`).
- **Why it matters:** library callers of `validityEvidenceComplete` can call an
  evidence set "complete" without V10, while the validity/publish CLI always
  injects it. This matches the documented "conditional" wording, but the
  small-sample block is only guaranteed on the CLI path.
- **Fix:** document the guarantee per entry point, or make V10 mandatory and
  always synthesise it (as the CLI already does).

## F3 - INFO: the default publication profile does not require V11/V12

- **Evidence:** `source-verified` (`publish-gate.ts:63-68`,
  `gates.ts:340-361`).
- **Why it matters:** nightly-harness and disclosure evidence can be absent in
  the default profile, so a default-profile pass is weaker than a strict one.
  This is documented; no code change is required, but the profile should be
  published with the verdict.

## Resolved since the previous report

- The earlier finding that a `rankedAttemptCount` written into the evidence file could
  publish without a board is **resolved**: V10's verifier is now sourced only from
  `--board` and returns `null` without one, so the gate fails closed
  (`publish-gate.ts:87-90`, `gates.ts:632-640`; runtime: no board →
  `recomputed=unavailable`, V10 fail).

## Checks that held

- `MIN_RANKED_ATTEMPTS` = 5; a one-attempt board is blocked by V10 and by
  `buildLeaderboard({publication:true})` (`results.ts:1217-1222`) -
  `source-verified` + `runtime-probed`.
- Mixing a large run with a tiny one uses the tiny count -
  `runtime-probed` (`rankedAttempts=1`).
- All-null fairness knobs fail V1 - `runtime-probed`.
- Missing V1/V3 (and other) verifiers fail their gates closed -
  `runtime-probed` + `source-verified`.
- `capabilityEnforcementReport({})` fails closed when no tool boundary is
  supplied - `source-verified`.
- A board with no usable counts returns 0, never a passing default -
  `source-verified` (`publish-gate.ts:208`).
