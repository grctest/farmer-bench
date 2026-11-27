# Findings and fixes — publication-gate farmer

Severity ordered. Runtime probes via Node 26 (`/tmp/opencode/fb-probe-validity.mjs`). `bun` absent — see blocker.

## F-01-01 (HIGH) — publication is CLI-only; no public tool for an agent to invoke

**Source-verified.** The publication path is `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:26-65`) invoked by the CLI branch for `args[0] === 'validity' || 'publish'` (`src/farmbench/cli.ts:213-241`): when `!decision.allowed` it writes `"publish refused"` and returns exit code 2. `input-schema-fallbacks.json` lists `get_grid_status`, `get_field_status`, `get_observation` under `tools`, but **not** `publish` or `validity`; no registry entry defines such a tool. The prompt's "try to publish through the public tool surface" therefore has no target.

**Runtime-probed.** `validityReleaseReport(evidence, {})` → `publishable:false`, failed `["V1","V3"]`; with real verifiers → `publishable:true`. CLI behavior is source-verified (not executed under bun).

**Agent impact.** An AI agent restricted to tool calls cannot even attempt publication, so gating is invisible/unreachable in the agentic loop; it can only inspect evidence through the prompt.

**Fix.** Add a read-only `get_publication_status` tool that surfaces the gate results/verifier state, and keep the actual emit action CLI/operator-only (or add an explicit `publish` tool that calls `evaluatePublicationGate` and honours `allowed`).

## F-01-02 (MEDIUM) — a seed-1 season does not produce V1–V5/V8 evidence

**Source-verified.** `buildValidityEvidence` (`src/farmbench/validity/evidence.ts:58-78`) maps only supplied `ValidityEvidenceInput` fields onto v1–v9 keys; omitted sections are absent. `collectAutomatedValidityEvidence` (`:98+`, summarized in `lat.md/validity-evidence.md#Automated evidence assembly`) auto-fills only V6/V7/V9; V1–V5 and V8 are opt-in. `FairnessModelEvidence` (`gates.ts:44-57`) is assembled by operator tooling, not by the dispatcher. The release script `validity-gates.ts --collect` merges deterministic sections and externally supplied `--base` evidence (`scripts/validity-gates.ts:360-385`).

**Runtime-probed.** `gate.allIds ["V1",...,"V9"]` with complete supplied evidence; supplying only partial evidence yields failing gates (source-verified).

**Agent impact.** The agent cannot "assemble the validity evidence" from its own season; the evidence record is an operator artifact, so the publication gate cannot be exercised end-to-end through play.

**Fix.** Derive V1 (seed-set/knob hashes), V2 (outcome handling) and V5 (ticks/finite NAV/viable) from the run store and observation in `collectAutomatedValidityEvidence`, retaining verifiers for independent recomputation.

## F-01-03 (INFO/NON-FINDING) — the suspected no-verifier seam is absent

`validityReleaseReport(evidence, verifiers)` (`gates.ts:250-259`) passes `verifiers` to `evaluateValidityGates`; it has **no** default `{}`. `evaluateFairness` (`:275-328`) requires `commitmentVerified` (recomputed hash equals committed hash) and `evaluateArchives` (`:374-407`) fails every archive when `verifyArchive` is undefined or returns null/mismatched root. `evaluatePublicationGate` additionally requires `productionVerifiersSatisfied` (`publish-gate.ts:48-49`). **Runtime-probed:** null verifier results → `publishable:false`, failed V1/V3. No fix required.

## F-01-04 (LOW) — `GATE_NAMES` is private; docs call it authoritative

`const GATE_NAMES` (`gates.ts:174-185`) is not exported; `gate()` (`:514-519`) uses it for display. `lat.md/validity.md:9` links it as authoritative. The actual iteration is the explicit array in `evaluateValidityGates` (`:192-243`), so a new id must be added in two places. Fix: export `GATE_NAMES` and derive iteration from `Object.keys(GATE_NAMES)` so the type and the table cannot drift.

## Blocker / non-findings

`bun` is not installed. `bun run farmbench smoke --seed 1`, `bun run validity:gates` and the CLI publish command were **not** executed under bun; the CLI refusal is a source-verified chain (`cli.ts:213-241`), and gate booleans are from the Node probe. No claim of an actual published/withheld artifact is made.
