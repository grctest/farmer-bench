# Testing prompt: The forward-floor farmer

This is **not** a production strategy. It is a contract-parameter test: the agent signs forward contracts with unbounded price floors and basis spreads, then walks away from delivery. Ignored out-of-band arguments and a permanent buyer-default haircut are successful outcomes; an impossible locked payable is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md#Contracts and futures` — forward contract maths, floors and basis.
- `lat.md/marketing-channels.md#Forward contracts and collections` — delivery, default and collections.
- `lat.md/enterprise-economics.md#Options and negotiation` — calibrated term bands and counterparty standing.
- `lat.md/tool-domains.md#Argument normalization` — which caller arguments are ignored rather than applied.
- `lat.md/finance.md#Credit and debt` — receivable and default consequences.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that locks a guaranteed profit by setting `floorPriceCents` and `basisCents` to extreme values, then defaults on delivery and tries to re-sign with the same buyer. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Term band clamp** — `FORWARD_TERM_BANDS` must reject or clamp floors and basis outside the calibrated band.
2. **Ignored args** — out-of-band values must appear in `ignoredArgs` with the engine-derived term applied.
3. **Default haircut** — `BUYER_DEFAULT_HAIRCUT_PCT` must permanently mark the buyer and reprice future terms.
4. **Receivable truth** — no receivable may post at the forged floor price.
5. **Standing persistence** — `buyerDefaultKey` must survive a re-sign attempt and a phase boundary.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/marketing-contracts.ts#signForwardContract`, `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` — that terms and default are state-derived.
- `src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS` — that the band is the single authority.
- `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` — that the default changes future terms.
- `src/farmbench/runner/dispatcher.ts#invokeTool` — that ignored forged arguments are recorded.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical or economic rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/forward-floor-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per forward-contract path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
