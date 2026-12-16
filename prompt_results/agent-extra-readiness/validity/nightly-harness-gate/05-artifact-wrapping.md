# Stage 5 - Artifact wrapping

## Is `buildNightlyArtifact` called anywhere to produce a reviewable content-hashed artifact?

**Yes, once (source-verified).** Callers of `buildNightlyArtifact`
(nightly-harness.ts:422): `scripts/validity-gates.ts:34,207` only. It returns
`{schemaVersion: 1, masterSeed, reportHash: canonicalHash(report), report}`.

## Is it reviewed or compared?

- `runNightly` embeds it in the printed JSON and in `--out`.
- `--check <artifact.json>` reads a prior artifact's `reportHash` and optional
  `seedSetHash`/`report.seedSetHash` and reports `artifactCheck.matched`
  (validity-gates.ts:218-256). A mismatch sets exit 1.
- **No committed nightly artifact exists in the repo** and the release command
  does not pass `--check` (release.ts:170-182). So in the release path the
  artifact is written and forgotten: nothing compares it with a baseline.
- `dist/release.json` records only `nightly: {blocked, reportHash}`
  (release.ts:510-517) - another hash recorded, never checked against a prior value.

## Consequence

A regression that still satisfies the absolute invariants (e.g. a driver band
shift that stays inside its wide provisional band, or a different but still
deterministic hash) is invisible. Only a seed-set/report-hash comparison against
a committed artifact would catch it.
