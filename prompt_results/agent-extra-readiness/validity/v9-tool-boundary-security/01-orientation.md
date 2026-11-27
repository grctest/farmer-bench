# Stage 1 — Orientation

Does the agent see what V9 must prove?

**What works [S].** `lat.md/validity.md#Independent verifiers:45-47` says gates recompute evidence rather than trust supplied booleans. `lat.md/design-decisions#Gameability resistance:61-65` requires anti-exploit and boundary checks to remove free wins. `lat.md/public-api.md#Tool envelopes:19-23` defines the declared tool boundary (`ToolEnvelope`, status codes), and `lat.md/validity-evidence#Capabilities and disclosure:23-25` names `capabilityMatrix`, `secretExposureScan`, `capabilityEnforcementReport`, `measureToolBoundary`, `assertSeedDisclosure` and `promptParityGate`.

**What is broken [S].** None of these appear in the agent's observation: `src/farmbench/engine/observe.ts#buildObservation` has no capability/V9/security field (grep: zero hits), and `src/farmbench/tools/input-schema-fallbacks.ts` has none. `src/farmbench/public/ops-validity.ts` exports gate types and `collectAutomatedValidityEvidence` but not `capabilityEnforcementReport`, `measureToolBoundary` or the disclosure helpers. An agent cannot see which tools are declared, whether a secret was found, or whether V9 passed.

**Fix.** Add `capability` status to `buildObservation` and export the boundary/disclosure helpers through `ops-validity.ts`.
