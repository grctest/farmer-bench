# Stage 1 — Orientation

**Verdict: PASS.** The docs name V1–V10, and the code enumerates the same ids with explicit verifier requirements.

**Doc intent.** `lat.md/validity.md#Publication gates`: nine gates V1–V9 plus conditional V10; missing sections render as failing gates; V1 and V3 require independent verifier results. `lat.md/validity.md#Independent verifiers`: verifiers recompute rather than trust flags.

**Source-verified.** `ValidityGateId` (`src/farmbench/validity/gates.ts:17-27`) lists V1–V10; `GATE_NAMES` (`:174-185`) gives display names; `ValidityEvidence` (`:151-166`) has optional v1…v10 sections; `ValidityVerifiers` (`:93-100`) exposes `recomputeCommittedSeedSetHash` and `verifyArchive`. `buildObservation` (`engine/observe.ts:2280+`) is the agent projection but carries no validity-gate state — that is expected: gates are operator/release concerns. `input-schema-fallbacks.json` includes the observation tools but no publish tool (F-01-01).

**Runtime-probed.** `gate.allIds ["V1","V2","V3","V4","V5","V6","V7","V8","V9"]` when no `v10` supplied; V10 appears only when ranking evidence is present (`gates.ts:240-242`).

**Agent impact.** The agent can read the gates in the prompt/docs but cannot see a gate result in its observation, and has no publish tool.

**Fix.** Surface a read-only `get_publication_status` tool (F-01-01).
