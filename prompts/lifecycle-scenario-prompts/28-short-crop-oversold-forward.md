# Prompt: The short-crop oversold-forward farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle: a farmer forward-sells more grain than the crop actually produces, and must confront a shortfall through a buy-back, roll, force majeure, default fee or appeal without double-counting the grain**. The purpose is to find out whether the contract shortfall path works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md#Forward contracts and collections` — forward contract terms, delivery, shortfall and default.
- `lat.md/marketing-channels.md#Specialty contracts` — specialty contract shortfall/quality terms.
- `lat.md/events-markets.md#Contracts and futures` — HTA/forward options and contract settlement.
- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` — identity-preserving shortfall rules.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — the buyer's/seller's obligation and default posting.

From these documents first, understand how a forward contract is settled on a short crop, what a roll/cancel/force majeure does, and what the seller may legally owe.

## 2. Adopt the persona

Adopt the perspective of an AI agent who sold forward before the crop failed. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Sign a forward contract for more than the eventual harvest, suffer a short crop, then work through the actual settlement: deliver what exists, buy back the shortfall, roll or cancel the contract, try force majeure, and handle any default fee/appeal. Demonstrate that the same bushels are not double-counted or paid twice.

## 3. Trace the multi-week loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real grain/contract/cash effect, not a notice-only result):

1. **Orientation** — do contract terms, elevator quotes and the contract status show quantity, delivery window, shortfall and the next enabling tool?
2. **Contract creation** — does `sign_marketing_contract` / `price_hta` record a real contract with quantity, basis, delivery day and payment terms?
3. **Short crop** — does the yield/harvest shortfall reduce the deliverable bushels against the contract instead of leaving an unchanged obligation?
4. **Partial delivery** — does delivering the available grain reduce the contract quantity, with correct grading and settlement?
5. **Shortfall settlement** — does the settlement charge the correct difference, and is there a buy-back/roll/cancel path with the documented cost?
6. **Force majeure** — does a claimed force majeure require real evidence and waive only the documented reconciliation, not the whole contract?
7. **Default** — does a seller default post the correct fee/standing consequence, and can it be appealed?
8. **Buyer default** — the mirror case: does a buyer default mark the contract and restore the seller's position correctly?
9. **No double-count** — confirm a delivered bushel cannot simultaneously satisfy two contracts, and a settled contract is removed from future settlement.
10. **Evidence** — does a fixed-seed oversold scenario show the contract quantity falling to zero and cash/standing reconciling, or is the shortfall cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether contract shortfall and default handling are wired and idempotent. Specifically verify:

- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`, `#forwardSettlementReceipt`, `#sellerShortfallKey`, `#buyerDefaultKey`, `#contractRollOutcome`, `#contractCancelOutcome`, `#forceMajeureReconciliationCents`, `#forceMajeureRecordActive`, `#restoreDefaultReputation`
- `src/farmbench/tools/registry/markets.ts` — `sign_marketing_contract`, `price_hta`
- `src/farmbench/tools/registry/advanced-systems.ts` — `roll_forward_contract`, `cancel_forward_contract`
- `src/farmbench/tools/registry/market-channels.ts` — `appeal_contract_default`
- `src/farmbench/tools/registry/markets-specialty.ts` — `settle_specialty_contract`, `cancel_specialty_contract`
- Confirm a shortfall cannot be silently netted against another contract and that force majeure requires evidence.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the shortfall/default/roll/cancel lifecycle. Do not audit unrelated market pricing beyond what the contract path uses. Do not weaken a default or force-majeure gate; report the gap instead. Expected refusals (no evidence, insufficient grain) are successful outcomes; a free roll or negative shortfall is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/short-crop-oversold-forward/` under `prompt_results/`. Within it create markdown documents mapping each stage of the shortfall loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed oversold exercise showing the observed result.
