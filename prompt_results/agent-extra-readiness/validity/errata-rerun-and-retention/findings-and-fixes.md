# Findings and fixes

## F16-1 — Medium — Replacement-only retention policy has no production caller

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError`
  (`:74-97`) ← `#assertReplacementChain` (`:99-111`, no caller) and tests
  (`tests/unit/validity/scoring-validity.test.ts:437`).
- Why: the policy that only a retained `harness_error` attempt may be replaced
  is never consulted by the season report or the release workflow. A bad
  replacement would only be rejected by the separate checks inside
  `replaceHarnessFailedAttempt`, which is itself not called by any command.
- Exact fix: call `assertReplacementChain` from `writeSeasonReport` (build an
  `EvidenceIndex` from the attempt manifests) and from `runReleaseWorkflow`
  before writing release evidence.
- Positive regression: a season with a `provider_failure` attempt replaced by a
  new run id is rejected.
- Negative regression: a legitimate `harness_error` replacement on the same
  seed passes.
- Re-verified: `assertReplacementOnlyForHarnessError` exists at `retention.ts:74-97`, `assertReplacementChain` at `:99-111` has no production caller, and only tests reference either (grep over `*.ts`) (source-verified). Fix is valid; when wiring it, see NEW-01 - the chain helper does not actually compare seeds.

## F16-2 — Medium — Adapter drift never forces a separate leaderboard entry

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/bundles.ts#detectAdapterDrift` (`:86-116`)
  ← `#assertSameAdapterEntry` (`:118-127`) ←
  `src/farmbench/validity/disclosure.ts#evaluateDisclosureGate` (`:190-193`).
- Why: the only production-ish caller passes an `adapter` argument, but
  `src/farmbench/validity/gates.ts#evaluateDisclosure` (`:622-626`) never
  supplies it, and `buildSeasonLeaderboard` does not compare provenance at all.
  A model/settings/rules/scoring change can therefore be merged into one board.
- Exact fix: in `buildSeasonLeaderboard`, group manifests by adapter identity
  via `detectAdapterDrift`/`adapterConfigDigest` and emit one board per group;
  pass `{ official, candidate }` provenance from the season report into
  `evaluateDisclosureGate`.
- Positive regression: two manifests differing in `scoringHash` produce two boards.
- Negative regression: identical provenance remains one board.
- Re-verified: `detectAdapterDrift` (`bundles.ts:86-116`) is reached only via `assertSameAdapterEntry` (`:118-127`), which `evaluateDisclosureGate` calls only when `adapter` is supplied (`disclosure.ts:190-193`); `gates.evaluateDisclosure` calls it with three arguments (`gates.ts:622-626`) and `buildSeasonLeaderboard` does not compare provenance (`reports.ts:126-147`) (source-verified). Fix is valid.

## F16-3 — Low — Drift/rerun helpers absent from the season report

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/season/reports.ts#buildSeasonLeaderboard` (`:126-147`).
- Why: even with F16-2 fixed at the release step, the on-disk report ranks
  everything together.
- Exact fix: annotate each leaderboard row with its errata/rerun status.
- Positive regression: a stale manifest is marked stale in the report.
- Negative regression: fresh manifests are unmarked.
- Re-verified: `buildSeasonLeaderboard` (`reports.ts:126-147`) consults neither drift, rerun nor replacement state (source-verified). Fix is valid; it is the report-side half of F16-2, so implement with the same grouping helper.

## F16-4 — Low — `replaceHarnessFailedAttempt` is public but has no CLI command

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt`
  (`:276-334`), exported at `src/farmbench/public/ops-season.ts:47`.
- Why: an operator can only use it programmatically; no `farmbench` subcommand
  wires it, so in practice a harness failure cannot be replaced through the tool
  surface.
- Exact fix: add a season CLI subcommand that calls it and records the result in
  the season manifest.
- Positive regression: the new subcommand replaces a failed harness attempt and
  the manifest shows both runs.
- Negative regression: it refuses a provider failure.
- Re-verified: `replaceHarnessFailedAttempt` (`manager.ts:276-334`) is exported at `ops-season.ts:47` and referenced only by tests and that barrel - no CLI subcommand calls it (grep over `*.ts`) (source-verified). Fix is valid.

## NEW-01 - Medium - `assertReplacementChain` checks season identity, not seed identity

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/retention.ts#assertReplacementChain` (`:99-111`), `#RetainedEvidenceRecord` (`:5-14`)
- Why: `assertReplacementChain` passes `sameSeed: failed.seasonId === replacement.seasonId` (`:106-110`). `RetainedEvidenceRecord` has no seed, base-seed or seed-index field (`:5-14`), so the helper cannot check the policy's "harness replacement must reuse the original seed" rule at all; it only proves both records are in the same season. A replacement for a different seed of the same season would be accepted once F16-1 wires the chain check.
- Exact fix: add `seed` (and optional `baseSeed`/`seedIndex`) to `RetainedEvidenceRecord` at index time and compare the failed and replacement seeds in `assertReplacementChain`; keep the season check as an additional guard, not the seed check.
- Positive regression: a `harness_error` replacement with the same season and same seed passes.
- Negative regression: same season, different seed is rejected with a seed-mismatch error; same seed, different season is also rejected.

## Enhancement pass summary

| Finding | Original | Disposition | Enhanced |
| --- | --- | --- | --- |
| F16-1 | Medium | Confirmed | Medium |
| F16-2 | Medium | Confirmed | Medium |
| F16-3 | Low | Confirmed | Low |
| F16-4 | Low | Confirmed | Low |
| NEW-01 | - | New | Medium |

Counts: confirmed 4, corrected 0, invalidated 0, new 1, superseded 0. All are `source-verified`; no runtime was re-probed. Verdict stays **Partially functional**.
