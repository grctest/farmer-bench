# V10 - ranked sample sufficiency

## Intent

`lat.md/validity.md#Publication gates`: V10 is emitted only when ranking
evidence is supplied, `evaluateRankedSample` consults
`MIN_RANKED_ATTEMPTS`, and "a small ranked sample cannot publish a rank".
`lat.md/scoring.md#Rankability and validity gates`: the floor is 5.
`README.md`: "a board needs at least five ranked attempts before it is
publishable".

## Current implementation

- `MIN_RANKED_ATTEMPTS = 5` (`src/farmbench/runner/rankability.ts:9`);
  `isSmallRankedSample(n) = n < 5` (`rankability.ts:100-102`).
- `evaluateRankedSample` (`src/farmbench/validity/gates.ts:625-642`) requires
  the count to be a safe non-negative integer, not small, **and** an
  independently recomputed count to equal it. A missing verifier yields
  `recomputed = null` and fails.
- `evaluatePublicationGate` always injects a V10 section
  (`src/farmbench/validity/publish-gate.ts:171-183`), even when the evidence
  file has none: `input.rankedAttemptCount ?? rankedAttemptCount ?? 0`. The
  verifier is `() => rankedAttemptCount ?? null` from the `--board` argument
  (`publish-gate.ts:87-90`).
- `readRankedAttemptCount` (`publish-gate.ts:193-209`) accepts an array or
  `{entries: []}`, maps each entry's numeric safe-integer `runCount`, and
  returns `Math.min(...counts)`; no entries yields 0.
- The leaderboard builder independently refuses to publish when any model group
  has fewer than five ranked attempts (`src/farmbench/runner/results.ts:1217-1222`).

## Runtime probe

Evidence JSON with one fairness model (all knobs null) and boards:

| Board | V10 result |
| --- | --- |
| `[{runCount: 10}, {runCount: 1}]` | **fail** - `rankedAttempts=1; minimum=5; smallRankedSample=true; recomputed=match` |
| no board | **fail** - `rankedAttempts=0; ...; recomputed=unavailable` |
| `[]` (empty) with evidence `rankedAttemptCount: 10` | **fail** - `rankedAttempts=10; ...; recomputed=mismatch` |
| `[{runCount: 10}, {}]` with evidence `rankedAttemptCount: 10` | **pass** - `rankedAttempts=10; ...; recomputed=match` |

All `runtime-probed`. The first three rows are the desired fail-closed
behaviour: mixing a large run with a tiny one uses the tiny count, and no board
cannot be substituted by a number in the evidence file.

The last row is the gap: the malformed entry contributes no count, so the
smallest-count rule never sees it. A board that contains an entry without a
usable `runCount` should not be able to pass.

## Assessment

- Smallest `runCount` used: **holds** when every entry carries a valid count.
- Floor of five enforced: **holds**.
- One-run board cannot publish: **holds**.
- Malformed board entry fails closed: **does not hold** - see F1.
