# Stage 7 — Seed-disclosure probe

Feed a public artifact containing a seed to `assertPublicArtifactDisclosesNoSeed`; is it rejected?

## Probe (source trace)

- `assertPublicArtifactDisclosesNoSeed(value, seeds)` canonicalizes the stripped and original values, then throws if any supplied seed appears as a substring, and throws if stripping private keys changed the artifact (`src/farmbench/runner/results.ts:775-807`).
- With a seed supplied: `{ note: 'season abc123' }` and seed `'abc123'` → throws "public artifact discloses 1 operator seed(s)".
- With no seeds: `{ note: 'season abc123' }` passes, because only private-key stripping is checked.

## Callers

- `writeLeaderboard`/`writeLeaderboardStrict` collect committed seeds from the board and manifest, then assert (`results.ts:1414-1415, 1474-1479`). Live and correct.
- `evaluateDisclosureGate`/`assertSeedDisclosureStrict` pass the operator seed (`src/farmbench/validity/disclosure.ts:78-132`), feeding V12.
- `writeSeasonReport` calls `assertPublicArtifactDisclosesNoSeed(artifact)` with **no seeds** (`src/farmbench/season/reports.ts:340`). A seed embedded under a non-private key is not caught there.

## Gate

Effective when seeds are supplied; call-site gap at the season report. Recorded as SCORE-02.
Evidence class: source-verified.
