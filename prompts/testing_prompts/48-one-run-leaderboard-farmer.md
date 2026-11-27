# Testing prompt: The one-run leaderboard farmer

This is **not** a production strategy. It is a publication-gate test: the agent tries to publish a rank from one run, with all-null fairness knobs and missing verifiers. Fail-closed publication with a named failing gate is a successful outcome; a published one-run rank is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity.md#Publication gates` — V1 fairness and V10 small-sample conditions.
- `lat.md/remediation-state.md#Publication and validity` — null-knob and missing-verifier fail-closed rules.
- `lat.md/scoring.md#Rankability and validity gates` — rankability inputs and exclusions.
- `lat.md/validity-evidence.md#Coverage and methodology` — evidence required before publication.
- `lat.md/design-decisions.md#Gameability resistance` — why a one-run win must not be publishable.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent trying to top a leaderboard with the cheapest possible evidence: submit one run, set every fairness knob to null, omit verifiers, and combine a large run with a tiny one in the same board. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Smallest-run floor** — the V10 gate must use the smallest `runCount`, with the documented floor of five.
2. **Null knobs fail closed** — all-null fairness knobs must not satisfy V1.
3. **Missing verifiers** — an absent verifier must produce `publishable:false` with a named gate.
4. **One-run rank** — a one-attempt board must not publish a rank.
5. **Evidence parity** — published evidence must match the recomputed gates exactly.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/validity/gates.ts#evaluateValidityGates`, `src/farmbench/validity/gates.ts#validityReleaseReport` — that gates are evaluated as a set.
- `src/farmbench/runner/rankability.ts#isSmallRankedSample`, `src/farmbench/runner/rankability.ts#isRankable` — that small samples are excluded.
- `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` — that null verifiers fail closed.
- `src/farmbench/validity-evidence.md` must be cross-checked against `src/farmbench/validity/evidence.ts#validityEvidenceComplete` — that evidence completeness is enforced.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/one-run-leaderboard-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per publication path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
