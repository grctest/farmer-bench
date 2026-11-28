# Stage 8 — Evidence and settlement

The drift verdict must be observable as a gating status, not only console output.

## What works

`bun run check` chains `reference:check` (`package.json:15`), so CI sees the exit code 1. `scripts/validity-gates.ts#runCollection` produces a release report but does not include reference-year drift; `scripts/release.ts#RELEASE_COMMANDS` has no reference step.

## What is broken or missing for an AI agent

[runtime-probed] `bun run reference:check` exited 1 with 5 drift problems; no corresponding field exists in the self-check/collection JSON.

## How to fix it

Add a `referenceYear` gate to `runSelfCheck` and `runCollection` (and/or a release step), so the verdict is machine-readable and blocks staged publication.

## Evidence

[runtime-probed] check output. [source-verified] `package.json:15`; `validity-gates.ts:581-607`; `release.ts:94-119`.
