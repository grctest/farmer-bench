# Smallest-run floor (V10)

## Scope

V10 must use the smallest `runCount` on the board and must refuse publication below the documented floor of five ranked attempts.

## Documented contract

- `lat.md/validity.md#Publication and validity`: "V10's floor is `MIN_RANKED_ATTEMPTS` = 5, and `readRankedAttemptCount` takes the smallest `runCount` on the supplied board, so a one-run board cannot publish." The count must be independently recomputed by `evaluateRankedSample`; a release without a board fails V10 closed.
- `lat.md/scoring.md#Rankability and validity gates`: `isRankable` is canonical, `MIN_RANKED_ATTEMPTS` guards small-sample publication, and `isSmallRankedSample` discloses small samples rather than silently dropping them.
- `README.md`: "a board needs at least five ranked attempts before it is publishable."

## Source verification

- `src/farmbench/runner/rankability.ts:9` — `MIN_RANKED_ATTEMPTS = 5`.
- `src/farmbench/runner/rankability.ts:183-185` — `isSmallRankedSample(n) => n < MIN_RANKED_ATTEMPTS`.
- `src/farmbench/validity/gates.ts:720-745` — `evaluateRankedSample` sets `small = !valid || isSmallRankedSample(rankedAttemptCount)` and requires `recomputed === rankedAttemptCount`; pass = `!small && verified`.
- `src/farmbench/validity/gates.ts:377-380`, `695-717` — V10 is conditional, and `validityReleaseReport` sets `publishable` only when every evaluated gate passes **and** `isStrictReleaseProfile(passedIds)` (all 13 gates present).
- `src/farmbench/validity/publish-gate.ts:392-444` — `readRankedAttemptCount` returns `counts.length === 0 ? 0 : Math.min(...counts)`; it throws `board entry is missing a positive integer runCount` for a missing/non-positive count and `board entry runCount disagrees with its runs array` when a `runs` array is present with a different length.

## Runtime probe (fixed seed / local JSON)

| Probe | Observed |
|---|---|
| `evaluateValidityGates` V10 with count 1, 2, 4 | `pass: false`, `smallRankedSample=true` |
| V10 with count 5, 6 | `pass: true`, `smallRankedSample=false` (with matching recompute) |
| V10 with no verifier | `pass: false`, evidence `recomputed=verifier missing` |
| V10 with board claim 5 / recompute 1 | `pass: false`, evidence `recomputed=mismatch` |
| `evaluatePublicationGate` one-run board `[{runCount:1,runs:[1]}]` | `rankedAttemptCount: 1`, V10 `pass:false` |
| `evaluatePublicationGate` mixed board `[{runCount:10},{runCount:1}]` | `rankedAttemptCount: 1` (smallest), V10 `pass:false` |
| Board `runCount:10` with only 1 run row | rejected: `board entry runCount disagrees with its runs array` |

The floor and the smallest-count rule behave as documented for well-formed boards.

## Findings surfaced here

- **F3** (medium): `evaluatePublicationGate` builds V10's *submitted* evidence from `input.rankedAttemptCount ?? 0` (`src/farmbench/validity/publish-gate.ts:293-302`) and ignores the board count until the verifier step. A well-formed five-run board without a duplicated `rankedAttemptCount` in the evidence JSON yields `rankedAttempts=0; smallRankedSample=true; recomputed=mismatch` though the board itself carries 5. See [findings-and-fixes.md](findings-and-fixes.md#f3).
- **F4** (medium): `readRankedAttemptCount` skips non-object entries (`if (!isRecord(entry)) continue;`, line 410) and accepts count-only entries with no `runs` array. Probes `[{runCount:10}, null]`, `[{runCount:10}, "one-run"]`, `[{runCount:10}]` and ten duplicate `runId` rows all produced `rankedAttemptCount: 10` and V10 `pass: true` once matching evidence was supplied.

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: floor verified; board parser divergences recorded (F3, F4)

