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

## F16-3 — Low — Drift/rerun helpers absent from the season report

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/season/reports.ts#buildSeasonLeaderboard` (`:126-147`).
- Why: even with F16-2 fixed at the release step, the on-disk report ranks
  everything together.
- Exact fix: annotate each leaderboard row with its errata/rerun status.
- Positive regression: a stale manifest is marked stale in the report.
- Negative regression: fresh manifests are unmarked.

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
