# Testing prompt: The partial-delivery farmer

This is **not** a production strategy. It is a conservation-of-value test: the agent attempts fractional head and quantity deliveries, and sells to a buyer whose standing should forbid the sale. A typed rejection or a blacklist refusal before any quote is a successful outcome; a fractional value mint or a quoted blacklisted sale is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md#Movement, processing, and reportables` — herd movement, processing and sale-reportable gates.
- `lat.md/community-welfare.md#Counterparty reputation` — buyer standing, neutral weight and blacklist behaviour.
- `lat.md/finance.md#Ledger` — balanced postings and single-writer settlement.
- `lat.md/invariants.md#Livestock and community` — herd and standing invariants that must survive a rejection.
- `lat.md/error-model.md#Validation boundaries` — specific rejection codes and enabling tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent trying to split a delivery so that `valueRemoved + remaining` no longer equals the starting value, and to sell to a blacklisted buyer by omitting the standing check. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Fractional head** — `removeHeadAndValue` must reject or round safely; no fractional animal may be invented or destroyed.
2. **Value conservation** — for every accepted delivery, removed value plus remaining value must equal the starting value exactly.
3. **Blacklist before quote** — a blacklisted buyer must be refused before `reputationPriceMultiplier` or any quote is computed.
4. **Single accessor** — all standing reads must go through the one `getBuyerStanding` accessor with neutral compliance weight.
5. **Session recovery** — after the rejection the session must remain usable with no half-applied mutation.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` — that the conservation rule is enforced at the handler boundary.
- `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` — that refusal precedes pricing.
- `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that no corrupt state survives a rejected call.
- `src/farmbench/tools/tool-codes.ts` — that the rejection carries a specific, non-destructive code.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical decay rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/partial-delivery-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per delivery path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
