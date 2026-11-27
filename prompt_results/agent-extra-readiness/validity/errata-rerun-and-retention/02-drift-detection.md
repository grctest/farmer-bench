# Stage 2 — Drift detection

`detectAdapterDrift` (`src/farmbench/validity/bundles.ts:85`) compares two `ResultProvenance` values and returns booleans for provider, model, settings, rules, catalog and scoring changes plus a combined `requiresNewEntry`.

## Live caller chain

- Definition: `src/farmbench/validity/bundles.ts:85` (`// @lat: [[validity-evidence#...Archive and drift comparison]]`).
- Production callers: **none**. A retried search of `src/` and `scripts/` for `validity/bundles` imports returns no matches.
- Test-only caller: `tests/unit/validity/scoring-validity.test.ts:39-40` imports `compareRunArchives, detectAdapterDrift`; line 412 calls it with a changed `modelKey`.
- Public surface: `src/farmbench/public/ops-validity.ts` does **not** export `bundles.ts`; `public/validity.ts` only re-exports that barrel.

So the helper is a published, tested function with no production caller — exactly the suspected seam in the prompt.

## `--seed 1` probe result

`probes/probe-semantics.ts` built `baseProv` with `buildResultProvenance({ rulesHash:'rules-v1', scoringHash:'score-v1', ... })` and diffed it:

| Changed field | Result |
|---|---|
| `rulesHash: 'rules-v1' → 'rules-v2'` | `rulesChanged: true`, `requiresNewEntry: true` |
| `scoringHash: 'score-v1' → 'score-v2'` | `scoringChanged: true`, `requiresNewEntry: true` |

The semantics are correct: a rule or scoring hash change is recognizable and is supposed to force a separate leaderboard entry.

## Observable effect (or lack of one)

`probes/probe-report.ts` used the **real** `--seed 1` season manifest (`data/seasons/~seed1/manifest.json`) and made a `rules-v2` twin of a rankable attempt (different `contentHash`/`archiveDigest`). `buildSeasonLeaderboard([rankable, drifted], { includeExcluded:true })` returned **one** entry for `scripted-1` with `runCount: 2`. No drift was detected, no second entry was created, and `buildSeasonReport(...)` returned keys with `hasDriftField: false`.

Structural reason: the real attempt's key list contains `contentHash`, `archiveDigest`, `stateHash`, `promptTemplateHash` — but **no** `rulesHash`, `scoringHash` or `catalogHash` (`carriesProvenanceHash: false` in the probe). The manifest cannot carry the inputs `detectAdapterDrift` needs.

Verdict: **Broken.** Drift detection is real but advisory-only; it never reaches a leaderboard or report. Fix: add provenance hashes to `AttemptManifest` (`src/farmbench/season/orchestration.ts`), call `detectAdapterDrift` in `buildSeasonLeaderboard`/`buildSeasonReport`, and split entries when `requiresNewEntry` is true. See F3 and F5.
