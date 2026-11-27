# Testing prompt: The lens-seed reconciler

This is **not** a production strategy. It is a documentation-versus-artifact test: the published docs disagree about which seed is profitable for the counterfactual lens harness. Replay every lens counterfactual from the published artifact and assert the actual `profitable` flags, delta signs and terminal hashes, then reconcile the prose claims with the source of truth.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity-evidence.md#Counterfactual lens harness` — the claim that only profitable seeds are graded.
- `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence` — the conflicting claim about seed 3 and losing seeds.
- `lat.md/agent-readiness.md#V4 scenario sweep (current implemented state)` — a cited seed-3 NAV figure.
- `lat.md/scoring.md#NAV and outcomes` — how profit and NAV are defined for a lens.
- `lat.md/validity.md#Publication gates` — what the published artifact is allowed to assert.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an auditor who trusts the artifact over the prose: load `docs/reference/scripted-year-baseline.json`, replay every environmental and sales lens pair under its recorded seed, and record each lens's profitable flag, NAV/cash delta sign and terminal hash. Use the seeds recorded in the artifact. Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Profitable flags** — each lens's recorded `profitable` flag must match a recomputed season on that seed.
2. **Seed selection** — `selectLensCounterfactualSeed` must grade only seeds that the artifact marks profitable.
3. **Delta sign** — careful/control deltas must have the sign the prose claims for the mechanic.
4. **Terminal hashes** — replayed hashes must match the published artifact exactly.
5. **Doc reconciliation** — name which of the conflicting doc claims is wrong and cite the artifact entry that settles it.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `docs/reference/scripted-year-baseline.json` — the authoritative artifact for lens seeds, flags and deltas.
- `src/farmbench/validity/counterfactual.ts` and `src/farmbench/validity/evidence.ts#buildValidityEvidence` — that selection and evidence come from the artifact.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — that profit and NAV are recomputed the same way.
- `src/farmbench/validity/gates.ts#evaluateValidityGates` — that a published claim passes the gates.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/lens-seed-reconciler/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per counterfactual reconciliation, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
