# Stage 7 — Seed-disclosure probe

Harness calls `[[src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed]]` against public artifacts.

## Probe results (verbatim)

```
SEED_DISCLOSURE_PRIVATE_KEY=REJECTED: public artifact contains private artifact fields
SEED_DISCLOSURE_VALUE_UNDER_PUBLIC_KEY=REJECTED: public artifact discloses 1 operator seed(s)
SEED_DISCLOSURE_SHORT_SEED_1=REJECTED: public artifact discloses 1 operator seed(s)
SEED_DISCLOSURE_CLEAN=ACCEPTED
SEED_LEAK_NO_SEED_LIST=ACCEPTED
SEED_LEAK_WITH_SEED_LIST=REJECTED: public artifact discloses 1 operator seed(s)
```

Inputs:
- private key: `{schemaVersion:1, seed:'operator-seed-1', note:'public'}` with seeds `['operator-seed-1']` → stripped-key branch fires.
- value under public key: `{schemaVersion:1, note:'the operator seed is operator-seed-1'}` with the same seed → substring scan fires.
- short seed: `{schemaVersion:1, note:'value 1'}` with seeds `['1']` → **false positive**: the `1` in `schemaVersion: 1` (and any other digit) is read as a seed disclosure.
- no seed list: `{schemaVersion:1, note:'seed 1 used'}` with default `seeds=[]` → **accepted**: the seed value is never scanned.
- clean artifact with a long non-matching seed → accepted.

## Code path

`results.ts:646-662`: strips `PRIVATE_ARTIFACT_KEYS` (`seed`, `rawSeed`, `seasonSeed`, `rngState`, `privateSeed`, API keys) via `stripPrivateArtifactFields:626-639`, then `seeds.filter(seed => seed.length > 0 && stripped.includes(seed))`. The substring test is naive, and the default empty `seeds` means value-level scanning is opt-in.

Production callers (grep over `src/`):
- `src/farmbench/validity/disclosure.ts#assertSeedDisclosure:51` — passes `[input.seed]`, but has **no production caller** (only `tests/unit/validity/scoring-validity.test.ts:309,317`).
- `src/farmbench/runner/results.ts#writeLeaderboard:1224` — `assertPublicArtifactDisclosesNoSeed(leaderboard)` with **no seeds**.
- `src/farmbench/season/reports.ts#writeSeasonReport:296` — `assertPublicArtifactDisclosesNoSeed(report)` with **no seeds**.

So the two artifact writers that actually publish data cannot detect a seed value embedded under a public key, and the one helper that does pass a seed is unwired. This is F2 and F4.

## Relation to gates

`lat.md/validity.md#Independent verifiers` says gates recompute seed commitments via `ValidityVerifiers.recomputeCommittedSeedSetHash`, but the release decision `validityReleaseReport` (`gates.ts:238-245`) calls `evaluateValidityGates(evidence)` with no verifiers (F3). V9 security (`gates.ts:461-472`) checks only tool declarations, forbidden capabilities and exposed secrets; it has no seed-artifact field.

## Verdict

Assertion logic exists and rejects a literal private-key leak, but it is both over-broad (short numeric seeds) and under-wired (no seeds passed by real writers, documented disclosure helper unused). Public artifacts are therefore not reliably seed-free, and `--seed 1` artifacts are specifically prone to false positives.
