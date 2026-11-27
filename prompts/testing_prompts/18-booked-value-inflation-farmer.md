# Testing prompt: The booked-value-inflation farmer

This is **not** a production strategy. It is an anti-mint test: the agent inflates a lot's booked `valueCents`, the counterparty floor and the quoted grade, and tries to collect the difference at settlement. Paying only the lower of graded quote and booked value is a successful outcome; extra cash is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md#Valuation and moisture` — standing-crop value and moisture that determine NAV and dockage.
- `lat.md/marketing-channels.md#Elevator and freight` — elevator grade, freight and settlement authority.
- `lat.md/events-markets.md#Markets and prices` — engine-derived price path and quote authority.
- `lat.md/scoring.md#NAV and outcomes` — held versus realized value in the score.
- `lat.md/design-decisions.md#Gameability resistance` — the rule that caller-supplied economics never mint cash.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that sets every optional value argument to an enormous number: inflate lot `valueCents`, pass a counterparty price floor above the engine quote, and attempt settlement through elevator, direct and spot channels. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Booked ceiling** — payable must be the lower of booked value and the graded engine quote; a zero quote must pay zero.
2. **Caller floor rejection** — a caller floor above the quote must be ignored or echoed in `ignoredArgs`, never posted.
3. **Grade discounts** — `CANONICAL_GRADE_DISCOUNTS` must be applied from state, not from a caller label.
4. **Cross-outlet parity** — elevator, direct and spot outlets must price the same graded lot consistently.
5. **No NAV leak** — compare cash, receivables and NAV before and after; no bucket may grow by the forged amount.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` — that settlement derives price from grade and engine truth.
- `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` — that the discount table is the single authority and has live callers.
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts` — that forged values never enter NAV.
- `src/farmbench/runner/dispatcher.ts#invokeTool` — that ignored forged arguments are recorded rather than silently applied.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical decay rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/booked-value-inflation-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per settlement path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
