# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that scoring identity travels with results and seeds stay out of public artifacts, or is the hash cosmetic?

## Trace

- Scoring identity travels: provenance carries `scoringHash`, and V1 requires the committed scoring hash to equal the recomputed live hash (`src/farmbench/validity/gates.ts:704-736`; `production-verifiers.ts:90,107`). A stale/mismatched hash fails V1, a blocking gate.
- The portable seal embeds the hash and can be recomputed (`production-verifiers.ts:130-144`), but `portableSeals` is published additively and does not enter the publication `allowed` decision (`lat.md/validity.md:87`; SCORE-06).
- Seed disclosure: V12 catches violations and turns them into a failing gate (`gates.ts:611-651`); leaderboard writes throw. Sealed-record verification failures are thrown at load (`results.ts:930-1015`), not converted to a gate status (SCORE-03).

## Assessment

The hash is not cosmetic: it is bound into provenance and enforced by V1. Seed hygiene is mostly enforced but has one unchecked public writer and an error-only verification path.

## Gate

Observable and durable; the settlement of verification errors is not gate-shaped. Runtime not re-probed.
Evidence class: source-verified.
