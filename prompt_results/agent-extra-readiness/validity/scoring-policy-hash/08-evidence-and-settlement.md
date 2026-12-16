# Stage 8 - Evidence and settlement

## Does a fixed-seed 365-day year produce observable evidence that scoring identity travels with results?

**Yes for provenance, partially for the score (source-verified).**

- A 365-day attempt produces a `RunResultRecord` whose provenance carries
  `scoringHash = SCORING_POLICY_HASH`, plus `rulesHash`, `catalogHash`,
  `engineBuildHash` and the season commitment (results.ts:191-251).
  `attemptContentHash` seals the scored core including that provenance
  (`lat.md/provenance-integrity.md#Manifest and result sealing`).
- V1 independently recomputes the scoring hash and requires the committed
  value to equal it; the production verifier reports the live hash
  (`production-verifiers.ts:104`), so a stale committed hash fails fairness.
- The tamper probe shows the score itself is outside the fingerprint; archive
  root + saved-score comparison (V3) is the compensating evidence.

## Do seeds stay out of public artifacts?

- Leaderboards: yes, `writeLeaderboard` collects seeds and asserts
  (results.ts:1417,1481).
- Season reports: only the key-name check runs (reports.ts:633), so a seed
  under a non-listed key would not be caught.
- Replay/manifest projections: the dashboard redaction drops seed fields
  (`lat.md/operator-dashboard.md#Redaction`), a separate mechanism.

## Settlement

Scoring identity changes no farm state. Its consequence is the V1 gate and the
sealed provenance; both are observable in `ProductionVerifierResults.scoringHash`
and the record's `provenance.scoringHash`.
