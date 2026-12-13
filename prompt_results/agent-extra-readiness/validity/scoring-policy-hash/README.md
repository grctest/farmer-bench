# Scoring policy hash - fresh audit

- Prompt: `prompts/extra-prompts/validity/08-scoring-policy-hash-farmer.md`
- Output: `prompt_results/agent-extra-readiness/validity/scoring-policy-hash/`
- Evidence mode: **source-verified only**. Per the re-run rules no app, dispatcher probe, full suite or live provider was run; runtime behaviour is "not re-probed".

## Verdict

The scoring identity is real and it does travel with results: `SCORING_POLICY_HASH` hashes the version, both haircut tables, the outcome-basis rule and three quality constants; the season attempt writes it into sealed `ResultProvenance`; `resultProvenanceFingerprint` covers that provenance; and `verifySealedRunResultRecord` rejects a tampered provenance/fingerprint pair. Seed disclosure also fails closed for private-key fields and for caller-supplied seeds.

The binding is narrower than the documentation claims. The hash does **not** cover every score-affecting constant (deferred-sale risk, liquidation window, residue NAV constants and bucket tables are outside it), so editing them changes NAV without changing the identity. The seal covers provenance, not the score, and it never compares the recorded `scoringHash` to the live policy hash, so a stale or forged scoring hash verifies. Finally, the leaderboard writer treats `baseSeed` as an operator seed while the leaderboard record itself carries `baseSeed`, which makes a public write with base seeds self-blocking.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 3 |
| Low | 2 |

## Documents

| Document | Prompt stage | Purpose |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1 | Policy hash, version and haircuts |
| [02-scoring-run.md](02-scoring-run.md) | 2 | NAV and outcomes from `scoreFarmRun` |
| [03-policy-identity.md](03-policy-identity.md) | 3 | What the hash binds and what it misses |
| [04-seal.md](04-seal.md) | 4 | Provenance fingerprint and scoring identity |
| [05-tamper-probe.md](05-tamper-probe.md) | 5 | Tampered record verification |
| [06-version-binding.md](06-version-binding.md) | 6 | Version change and sealed identity |
| [07-seed-disclosure-probe.md](07-seed-disclosure-probe.md) | 7 | Public artifact seed leakage |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8 | Fixed-seed year: bound or cosmetic |
| [findings-and-fixes.md](findings-and-fixes.md) | - | Severity-ranked findings with exact fixes |

## Technical vs economic result

- Technical: identity and sealing exist and detect provenance tampering, but the hash omits score-affecting policy and the seal does not cover the score.
- Economic: benchmark-instrument machinery, not farm economics; no 365-day gameplay claim is made because runtime was not re-probed.
