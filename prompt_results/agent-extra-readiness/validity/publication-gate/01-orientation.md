# Stage 1 — Orientation

The agent/operator must see which V1–V9 gate ids exist and which require an independent verifier.

## What works

`ValidityGateId` (`src/farmbench/validity/gates.ts:18-28`) enumerates V1–V10; `GATE_NAMES` (`:176-187`) and `evaluateValidityGates` (`:190-247`) are authoritative. `lat.md/validity.md:9-11` documents that V1 and V3 require independent verifiers; the public facet `src/farmbench/public/ops-validity.ts` re-exports `evaluateValidityGates`, `validityReleaseReport` and the evidence types.

## What is broken or missing for an AI agent

The agent inside a season does not see gate ids or verifier requirements: no gate tool is registered in the dispatcher tool catalog, and `buildObservation` (`engine/observe.ts`) has no validity fields. Gate awareness is operator/CLI-only.

## How to fix it

If in-run publication is intended, expose a read-only `get_validity_status` tool that projects `missingEvidenceSections` and required verifier ids; otherwise document the gates as operator-only in `README.md`.

## Evidence

[source-verified] `gates.ts:18-28,176-247`; `public/ops-validity.ts`; `lat.md/validity.md:7-11`.
