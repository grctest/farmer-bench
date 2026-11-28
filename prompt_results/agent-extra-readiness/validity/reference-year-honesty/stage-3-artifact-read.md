# Stage 3 — Artifact read

The committed artifact must be parsed and validated, not trusted.

## What works

`readReferenceArtifact` (`reference-year-common.ts:62-67`) parses `docs/reference/scripted-year-baseline.json`; `check-reference-year.ts:28-45` validates `kind` and `years`, `:40-45` validates the attempt array, `:122-150` validates `scenarioSeed`/`mechanicBands`, `:152-193` validates `mechanicScenarios`, `:195-218` validates all 120 lens counterfactuals.

## What is broken or missing for an AI agent

[runtime-probed] the check rejected stale values rather than trusting the file: it reported 5 concrete drift problems and exited 1. `PUBLISHED_PROFITABILITY_FLOOR_CENTS=1` (`:21`) is a flag-consistency rule, not an unprofitable-year rejection.

## How to fix it

Keep the validation. Add a schema-version check on the artifact so a shape change fails with a typed error instead of scattered missing-field messages.

## Evidence

[runtime-probed] reference check output. [source-verified] `check-reference-year.ts:28-218`.
