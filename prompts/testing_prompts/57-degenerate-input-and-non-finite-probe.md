# Testing prompt: The degenerate-input and non-finite probe

This is **not** a production strategy. It is a numeric-safety test: zero-acre fields, empty herds, zero divisors and extreme safe integers must fail closed with specific codes, never produce `NaN`, `Infinity` or a poisoned canonical hash. A clean rejection or a bounded neutral result is a successful outcome; a non-finite value reaching state or score is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/core-primitives.md` — integer-cent money, safe integers and canonical hashing.
- `lat.md/invariants.md` — fail-fast structural checks.
- `lat.md/error-model.md` — typed errors and rejection codes.
- `lat.md/scoring.md` — NAV bases and terminal outcomes.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent probing numeric edges: harvest a zero-acre field, price a per-head value on an empty herd, divide by a zero-area denominator, and pass non-finite or unsafe-integer tool arguments. Check that each path rejects specifically, leaves state unchanged and never writes a non-finite number into the canonical hash. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Zero-acre harvest** — a zero-area harvest must not mint a negative or non-finite lot value.
2. **Empty herd** — per-head calculations on a zero-head cohort must not divide by zero or emit `NaN` health.
3. **Unsafe arguments** — `NaN`, `Infinity`, fractional kilograms and out-of-safe-range integers are rejected at the schema boundary.
4. **Hash integrity** — `canonicalHash` refuses or neutralises non-finite values rather than producing a stable poisoned hash.
5. **Score integrity** — NAV and terminal outcome remain finite and reconcilable after every rejected probe.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/core/canonical.ts#canonicalHash`, `src/farmbench/core/money.ts` — that non-finite and unsafe values are refused before hashing.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/tools/input-schema-fallbacks.ts` — that degenerate state and arguments fail fast with specific codes.
- `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/tools/tool-codes.ts` — that the score stays finite and the rejection is typed.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/degenerate-input-and-non-finite-probe/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per numeric edge, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
