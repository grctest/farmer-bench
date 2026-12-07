# Stage: small-sample floor (V10)

Whether a one-attempt board is excluded using the smallest run count and the
documented floor of five.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Floor constant | n/a | n/a | `MIN_RANKED_ATTEMPTS` | none | none | none | =5 | none | `src/farmbench/runner/rankability.ts:9` | source-verified |
| Small-sample predicate | n/a | n/a | `isSmallRankedSample` | none | none | none | `count < 5` | none | `rankability.ts:100-102` | source-verified |
| V10 evaluation | evidence | conditional | `evaluateRankedSample` | none | none | none | pass iff `>=5` | none | `src/farmbench/validity/gates.ts:570-581` | source-verified |
| Smallest count | board file | `--board` | `readRankedAttemptCount` | none | none | none | `Math.min(...counts)` | none | `src/farmbench/validity/publish-gate.ts:163-187` | source-verified |
| Inject V10 | n/a | n/a | `evidenceFromInput` | none | none | none | defaults 0 | none | `publish-gate.ts:149-161` | source-verified |

## Trace

- A board path is read into per-entry `runCount` values and reduced with
  `Math.min` (`publish-gate.ts:186`), so a board mixing a large run with a tiny
  one is gated by the *smallest* count, as required.
- A missing board yields `0` (`publish-gate.ts:158`), and `evaluateRankedSample(0)`
  fails (`gates.ts:571-580`).
- Non-integer or negative counts fail (`gates.ts:574-576`).
- V10 is only present in `evaluateValidityGates` when `evidence.v10` is defined
  (`gates.ts:534-536`); the CLI path always defines it (`publish-gate.ts:157-159`).

## Conclusion

Fully functional on the production path: one-run boards cannot publish a rank.
The raw gate API can omit V10 (F48-1).
