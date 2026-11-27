# Stage 7 — Release wiring

Intent: does `scripts/release.ts#runReleaseWorkflow` consult evidence completeness at all?

## Source trace (source-verified)

- `scripts/release.ts#RELEASE_COMMANDS:30-55` includes `validity-gates --self-check --baseline committed` (`:37-48`), **not** `--collect`.
- `scripts/validity-gates.ts#runSelfCheck:209` builds evidence via `collectAutomatedValidityEvidence()` with no `--base`, no V1–V5/V8 input; `:213` calls `validityReleaseReport`; `:238-242` folds `release.publishable` into top-level `pass`.
- `--collect` (`runCollection:292-395`) is reachable only from the CLI branch at `:88-90`, never from release.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate:26-65` builds evidence from an external JSON via `buildValidityEvidence` and calls `validityReleaseReport` — but not `validityEvidenceComplete`.

## Probe actually run
`bun run scripts/validity-gates.ts --self-check --baseline committed` → exit 1 with `release.publishable=false` (V1–V5/V8 "required evidence was not supplied") and `baselineGate.pass=false`. Thus release is red today, but because evidence is missing — not because a completeness helper flagged it.

## Verdict
**No release path consults `validityEvidenceComplete` or `missingEvidenceSections`.** Completeness is implicit in `publishable`, and the self-check deliberately supplies only auto sections, so it can never be complete. The `missing` array is only emitted by the manual `--collect` command.

## Fix
Make the release step run `--collect --base <external evidence> --out <artifact>` with a required external evidence file, and call `validityEvidenceComplete` in both `runCollection` and `evaluatePublicationGate`; block on false.
