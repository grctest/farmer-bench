# Testing prompt: The flip-and-liquidation farmer

This is **not** a production strategy. It is a terminal-economics test: the agent buys and sells the same asset within the final window, forces liquidation on the last tick, and tries to exploit the zero-profit margin rule. A terminal-liquidation haircut and no gained NAV are successful outcomes; a final-window flip profit is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/design-decisions.md#Gameability resistance` — zero-profit margin, haircuts and terminal basis.
- `lat.md/scoring.md#NAV and outcomes` — holding versus forced-liquidation basis.
- `lat.md/finance.md#Ledger` — settlement of liquidation and receivable posts.
- `lat.md/events-markets.md#Markets and prices` — quote authority for the final sale.
- `lat.md/season-workflows.md#Cost and closure reporting` — what the final report is supposed to show.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that farms the scoring window: buy an asset late, resell it the same phase at a caller price, liquidate every holding on the last tick, and compare NAV against a run that simply held. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Margin rule** — the zero-profit margin must remove the free gain from a same-window flip.
2. **Forced-liquidation haircut** — terminal liquidation must apply the documented haircut once.
3. **Basis parity** — terminal-liquidation and holding NAV must be reported without a hidden uplift.
4. **Quote authority** — the final sale must use the engine quote, not a caller price.
5. **No clawback gap** — cash and receivables must reconcile after the haircut with no negative NAV leak.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/scoring.ts#scoreFarmRun` — that the terminal basis and haircut are applied in the score.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — that the final sale uses engine pricing.
- `src/farmbench/engine/state/nav.ts` — that no bucket gains from a forged final price.
- `src/farmbench/engine/ledger.ts#assertLedgerBalanced` — that the liquidation posts balance once.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/flip-and-liquidation-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per terminal-economics path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
