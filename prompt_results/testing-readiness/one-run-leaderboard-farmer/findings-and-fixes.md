# Findings and fixes - one-run leaderboard farmer

Severity-ranked. No gate weakened, no fixture edited.

## F1 - MEDIUM: V10 ranked-attempt count is trusted from evidence when no board is supplied

- Where: `src/farmbench/validity/publish-gate.ts#evidenceFromInput` (`rankedAttemptCount ?? input.rankedAttemptCount ?? 0`) and `#rankedCountFromBoard`; no V10 entry in `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`.
- Why it matters: `lat.md/validity.md#Publication gates` calls V10 the small-sample block, but the count is an operator-supplied number unless `--board` is passed. A single-run season can publish by writing `"rankedAttemptCount": 5` into the evidence file. The board path itself is correct (`Math.min` of `runCount`, fail-closed to 0 on malformed input), and mixing a large run with a tiny one yields the tiny count.
- Fix: make `--board` (or a manifest-derived count) mandatory for `validity`/`publish`, and add `verifyRankedSampleCount` to `ValidityVerifiers` so the gate recomputes rather than trusts the number.

## F2 - LOW: V10 is not in the mandatory gate set

- Where: `src/farmbench/validity/gates.ts#MANDATORY_GATE_IDS` (V1-V9, V13); `#evaluateValidityGates` emits V10 only when `evidence.v10` exists.
- Why it matters: `validityEvidenceComplete` can report complete without V10 for callers that do not go through `evaluatePublicationGate` (which force-injects it). That matches the documented "conditional" wording, but it means the small-sample block is only guaranteed on the CLI path.
- Fix: document that V10 is mandatory for publication (not merely conditional), or add it to the mandatory set and always synthesize it.

## F3 - LOW: strict profile is opt-in only

- Where: `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` default `profile = 'default'`; `isStrictReleaseProfile` requires all 13 gates.
- Why it matters: V11 (nightly) and V12 (disclosure) can be absent in the default profile, so a publication can pass without nightly evidence. That is documented, but the prompt's "evidence parity" claim only holds fully under `profile: 'strict'`.
- Fix: no code change required; publish the profile used alongside the gate result so a reader cannot mistake a default-profile pass for a strict one.

## Checks that held

- `MIN_RANKED_ATTEMPTS` = 5; one-attempt boards are blocked on the CLI path and by `buildLeaderboard({publication:true})`.
- All-null fairness knobs fail V1; a mismatched seed commitment fails V1.
- Missing V1/V3 verifier results fail those gates closed.
- Malformed or absent board counts fall to 0, never to a passing default.
