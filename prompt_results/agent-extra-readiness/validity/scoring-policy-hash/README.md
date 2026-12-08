# Scoring policy hash audit

**Lens:** scoring identity is bound into sealed result provenance, and public artifacts must not disclose seeds.
**Entity:** FarmBench scoring identity (`src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH`) and sealed-result provenance (`src/farmbench/runner/results.ts`).
**Verdict:** Partially functional -> Partially functional (unchanged; all six original findings re-confirmed, one Medium added).

> **Enhancement pass:** 6 original findings re-verified: 6 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, Medium). `SCORING_POLICY_HASH` still binds version + both haircut tables; sealed-record verification still does not bind the score; the season report still passes no seeds to the disclosure check.
**Technical result:** `SCORING_POLICY_HASH` binds `SCORING_POLICY_VERSION`, both haircut tables, the outcome→basis rule and quality constants, and it feeds provenance `scoringHash`, the portable seal and V1's recomputed scoring check. Seed disclosure is enforced at leaderboard writes and surfaced by V12. However `verifySealedRunResultRecord` only checks the provenance fingerprint and provider/model identity: a consistently edited score passes, and provenance hashes are not bound to committed values. `writeSeasonReport` checks for seed leakage without passing any seeds, and the disclosure check itself false-positives on short seeds (NEW-01).
**Economic result:** No NAV change. Haircuts remain the sole liquidation authority; the ledger/NAV identity is unaffected.

## Stage index

| Stage | Document | Gate summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](./stage-1-orientation.md) | Policy identity not agent-facing |
| 2 Scoring run | [stage-2-scoring-run.md](./stage-2-scoring-run.md) | Authoritative `scoreFarmRun` |
| 3 Policy identity | [stage-3-policy-identity.md](./stage-3-policy-identity.md) | Both tables + version bound |
| 4 Seal | [stage-4-seal.md](./stage-4-seal.md) | Fingerprint over provenance only |
| 5 Tamper probe | [stage-5-tamper-probe.md](./stage-5-tamper-probe.md) | Score tamper undetected |
| 6 Version binding | [stage-6-version-binding.md](./stage-6-version-binding.md) | Version changes the hash |
| 7 Seed-disclosure probe | [stage-7-seed-disclosure-probe.md](./stage-7-seed-disclosure-probe.md) | Rejects when seeds supplied |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | V1/V12 blocking; seal error-only |

See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days (audit brief). Runtime not re-probed.
