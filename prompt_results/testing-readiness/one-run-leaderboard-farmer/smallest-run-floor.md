# Smallest-run floor

**Docs:** `lat.md/validity.md#Publication gates`, `lat.md/scoring.md#Rankability and validity gates`. **Source:** `validity/publish-gate.ts#readRankedAttemptCount:96`, `runner/rankability.ts#MIN_RANKED_ATTEMPTS:6`, `runner/rankability.ts#isSmallRankedSample:77`. Evidence `S`,`R`.

## Intended behaviour

V10 must judge the smallest `runCount` on a board, with a documented floor of five.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Large run + tiny run on one board | `readRankedAttemptCount` collects safe-integer `runCount`s and uses `Math.min(...counts)` (`publish-gate.ts:96-110`) `S` | guarded |
| Floor value | `MIN_RANKED_ATTEMPTS = 5`; `isSmallRankedSample(4) = true`, `(5) = false` `R` | guarded |
| Malformed board | No parseable counts yields 0, which fails V10 — correct but conflated — **F-1 (Low)** | note |

## Verdict

**HELD** on the floor; one Low finding F-1 on malformed-board attribution.
