# Stage 2 — Evidence assembly

A `--seed 1` season should produce the artifacts the gates consume.

## What works

`collectAutomatedValidityEvidence` (`validity/evidence.ts:123-151`) auto-fills V6/V7/V9 from live harnesses and the measured tool boundary; `collectArchiveEvidence` (`:162-203`) verifies archive manifests; `scripts/validity-gates.ts:280-326` emits a nested `evidence` object with `v1…v9` keys. `buildValidityEvidence` (`:52-87`) maps a **flat** `ValidityEvidenceInput` onto the same keys, and missing sections stay absent.

## What is broken or missing for an AI agent

`bun run farmbench publish <collector output>` passes the nested object into `evidenceFromInput` (`publish-gate.ts:77-85`), which calls `buildValidityEvidence` on it. Because the nested object has no flat keys (`committedSeedSetHash`, `models`, `outcomes`, …), every section is dropped and all ten gates report "required evidence was not supplied". `[runtime-probed]` nested file → all V1–V10 fail; flat file → V2,V4–V9 pass.

## How to fix it

Normalize both shapes: in `evidenceFromInput`, spread any `v1…v10` keys from the parsed object into the `ValidityEvidence` result (with shape validation), or add an explicit `fromValidityEvidence()` adapter used by the CLI. Keep unknown keys rejected so an agent cannot fabricate a passing report.

## Evidence

[runtime-probed] publish CLI probes in probe log. [source-verified] `publish-gate.ts:32-45,77-85`; `evidence.ts:30-87`; `validity-gates.ts:280-326`.
