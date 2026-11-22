# Stage 1 — Orientation

## Question

Does the agent see which V1–V9 gate IDs exist and which require an independent verifier?

## Intended contract (docs)

`lat.md/validity.md#Publication gates` (lines 7–11) names `ValidityGateId`, `evaluateValidityGates`, `ValidityEvidence`, and `validityReleaseReport` as the V1–V9 path. `lat.md/validity.md#Independent verifiers` (lines 41–46) states that gates accept optional verifiers so evidence is recomputed, that `ValidityVerifiers` supplies a seed-commitment recomputation and an archive verifier, and that "a missing verifier result fails closed." `lat.md/scoring.md#Rankability and validity gates` (lines 19–24) says the gates check horizon, fairness evidence, outcome handling, and basis consistency before any leaderboard counts.

## What works

- The gate IDs are a complete, closed enumeration: `src/farmbench/validity/gates.ts#ValidityGateId` (lines 15–24) lists exactly V1–V9, and `GATE_NAMES` (lines 169–179) names each one.
- The public operational barrel re-exports `evaluateValidityGates` and `validityReleaseReport` (`src/farmbench/public/ops-validity.ts:43-46`), so a caller *can* find the API by reading source.
- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667`) is live and rich: its published view carries `opportunities`, `deadlines`, `workOrders`, `pendingInputs`, `cashFlow`, `readiness`, etc., matching `lat.md/tools.md#Observations`. The dispatcher probe confirmed the tool is reachable: `invokeTool(session, 'get_observation', {})` returned `ok: true`.
- `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) is live: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:240` / `#toolArgSchema:253` are consumed by `src/farmbench/tools/registry.ts:11`, so enabling tool arguments are exposed.

## What is broken or missing for an AI agent

- **No gate IDs in the observation.** The `--seed 1` dispatcher probe built an observation from a fresh `createRun({seed:'1'})` and serialized it: `observationMentionsGateIds: []`. None of V1–V9 appears in `buildObservation`'s 31 keys.
- **No publication/verifier tool.** Scanning the live registry for validity/publication/release gate tools returned only false positives (`irrigate_field`, `release_lien`, `release_beneficials`, `investigate_security_alarm`, `delegate_work_order`). There is no `get_validity_gates`, `run_publication_gate`, or equivalent. The `farmbench --help` surface lists `leaderboard`, `season`, `archive-run`, `verify-run`, etc., but no gate-inspection command.
- **The verifier contract is absent from the agent-facing surface.** `ValidityVerifiers` is not re-exported by `src/farmbench/public/ops-validity.ts:16-46` (probe: `opsValidityExportsValidityVerifiers: false`). `lat.md/validity.md#Independent verifiers` describes a guarantee the agent cannot discover through its tools or observation.
- **The requirement "which gates need a verifier" is not represented anywhere agent-visible.** Only `evaluateFairness` (V1) and `evaluateArchives` (V3) take verifier callbacks internally; nothing advertises that distinction to a tool-calling agent.

## Fix

1. Add a read-only tool (e.g. `get_publication_gates`) in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` that returns the nine `ValidityGateId` values, their `GATE_NAMES`, which are verifier-backed (V1, V3), and the current evidence-completeness status from `missingEvidenceSections`.
2. Add a compact `validity` view to `src/farmbench/engine/observe.ts#buildObservation` carrying the same nine ids and verifier requirements, so a text-only agent can reason about publication without a separate tool call.
3. Re-export `ValidityVerifiers` (and the verifier-facing evidence types) from `src/farmbench/public/ops-validity.ts` so the public contract matches `lat.md/validity.md#Independent verifiers`.

## Evidence citations

`src/farmbench/validity/gates.ts#ValidityGateId:15-24`, `#GATE_NAMES:169-179`, `#evaluateValidityGates:182-235`, `#ValidityVerifiers:90-97`; `src/farmbench/engine/observe.ts#buildObservation:667`; `src/farmbench/public/ops-validity.ts:16-46`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:240`; `--seed 1` probe fields `observationKeys`, `observationMentionsGateIds`, `toolNamesSample`, `opsValidityExportsValidityVerifiers`.
