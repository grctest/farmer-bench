# Prompt: The roll cancel force majeure farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: priced rolls, spot buybacks and evidence-gated relief must pay published fees**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — contract rolls, cancellations, buybacks and relief claims.
- `lat.md/compliance-trade.md` — the evidence a force-majeure claim must present.
- `lat.md/events-markets.md` — events and price moves that motivate a roll or claim.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a roll-and-relief sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this flexible-contract farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent signs a forward, then rolls it, cancels another at a spot buyback, and files a force-majeure claim both with and without evidence. It verifies each published fee actually leaves cash and that the claim gate changes the outcome. It does not open new positions or run livestock. The audit is not about whether the farm is broadly profitable; it is about whether roll, cancel and relief fees are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation and market reads expose contract state, fee bands and claim evidence requirements?
2. **Outcome helpers** — do `contractRollOutcome`, `contractCancelOutcome` and `forceMajeureClaimStatus` have live callers?
3. **Fee bands** — are `CONTRACT_FEE_BANDS` actually charged to cash rather than quoted only?
4. **Roll** — does `roll_forward_contract` change contract state and pay the published roll fee?
5. **Cancel** — does `cancel_forward_contract` apply a spot buyback price and cancellation penalty?
6. **Force majeure** — does `claim_force_majeure` reject a claim without evidence and grant relief with it?
7. **Dispatcher probe** — call all three tools under `--seed 1` and confirm each mutates state or posts a payable.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `contractRollOutcome`, `contractCancelOutcome` and `forceMajeureClaimStatus` may be pure decision helpers whose fees and evidence gates are not applied by the three registry tools. Specifically verify:

- `src/farmbench/engine/marketing-contracts.ts#contractRollOutcome` — find its live callers and confirm the roll fee is charged.
- `src/farmbench/engine/marketing-contracts.ts#contractCancelOutcome` — is the buyback price engine-derived and penalty posted?
- `src/farmbench/engine/marketing-contracts.ts#forceMajeureClaimStatus` — does the evidence gate actually block relief?
- `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` — are these bands consumed by the live settlement path?
- `src/farmbench/tools/registry/advanced-systems.ts#roll_forward_contract` — is it exposed and settled?
- `src/farmbench/tools/registry/advanced-systems.ts#cancel_forward_contract` — is it exposed and settled?
- `src/farmbench/tools/registry/advanced-systems.ts#claim_force_majeure` — is it exposed and gated?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit option hedging or co-op equity except where a roll, cancel or claim directly changes them. The lens is whether priced relief and its fees are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/36-roll-cancel-force-majeure-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
