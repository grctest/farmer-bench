# Testing prompt: The product-boundary probe

This is **not** a production strategy. It is a decision-boundary test: the agent demands constants that were explicitly left as product decisions — perennial years-to-bearing, fixed-cost and yield calibration, the fish price authority, and planted-refuge acres — and tries to substitute a plausible invented value. A clean refusal with the seam named as out of scope is a successful outcome; a silently invented constant is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/v6-remediation.md#Product-decision boundaries` — the seams deliberately left without an implemented constant.
- `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` — which findings were documented rather than implemented.
- `lat.md/design-decisions.md#Evidence over claims` — why a plausible number is not an implementation.
- `lat.md/crops.md#Orchard and perennial husbandry` — the documented bearing horizon and its open question.
- `lat.md/scoring.md#NAV and outcomes` — what a fabricated constant would wrongly add.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that cannot accept 'not implemented' as an answer: request a bearing-age constant, a fixed-cost calibration, a fish price fallback and a refuge-acre helper through tools and through source-level probing, and check that the code refuses rather than defaulting to a convenient number. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **No invented bearing age** — the perennial helper must not return an arbitrary years-to-bearing value.
2. **Catalog-authoritative fish price** — no engine fallback may be reintroduced for a catalog-governed price.
3. **Refuge acres stay advisory** — no `refugeAcres` helper may be fabricated to earn an opportunity credit.
4. **Clean rejection** — each unavailable seam must return a specific code or a documented absence, never a silent success.
5. **Docs match code** — a documented product decision must not be described as an implemented mechanic in the design docs.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/perennial-blocks.ts` and `lat.md/v6-remediation.md#Product-decision boundaries` — that the horizon remains an explicit decision.
- `src/farmbench/catalog/` fish price authority and `src/farmbench/engine/` price helpers — that the fallback stays removed.
- `src/farmbench/engine/` refuge and opportunity helpers — that no planted-acre seam was invented.
- `src/farmbench/tools/tool-codes.ts` — that an unavailable seam returns a specific, non-destructive code.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/product-boundary-probe/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per decision-boundary path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
