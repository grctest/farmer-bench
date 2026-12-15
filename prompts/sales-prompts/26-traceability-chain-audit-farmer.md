# Prompt: The traceability-chain-audit farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: lot lineage and custody records should reduce sale risk and rejection**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — traceability, custody records and buyer rejection rules.
- `lat.md/crops.md` — lot lineage from field to harvested and stored grain.
- `lat.md/enterprise-economics.md` — how traceability and rejection risk affect realized proceeds.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a traceability-backed sale is supposed to be able to do.

## 2. Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this traceable farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent records lot lineage and custody, runs chain audits, and verifies that a complete chain reduces rejection and improves realized cash. It does not audit mycotoxin grading, general fertility or home life; traceability-to-price transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether chain-of-custody value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` expose lot lineage, custody gaps and audit status before sale?
2. **Record creation** — call `recordChainAudit`; is it exposed and does it mutate a durable record?
3. **Completeness** — trace `traceabilityComplete`; does an incomplete chain change buyer acceptance or price?
4. **Audit report** — check `chainAuditReport`; is it more than a notice and does a sale tool read it?
5. **Residue coupling** — call `residueTestOutcome` through the public sale surface; does lineage affect the outcome?
6. **Rejection and risk** — under `--seed 1`, compare a fully traced lot and an untraced lot; rejection and cash must differ.
7. **Remediation** — can the agent repair custody gaps before sale and recover the value?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `recordChainAudit` and `chainAuditReport` may create records that no ordinary sale or residue check ever reads (the honey/neighbour gate in `neighbourSaleBlock` is the known reader), making traceability cosmetic. Specifically verify:

- `src/farmbench/engine/food-safety.ts#traceabilityComplete` — is completeness a real gate on a sale?
- `src/farmbench/engine/chain-audit.ts#recordChainAudit` — is it exposed and does it change state used downstream?
- `src/farmbench/engine/chain-audit.ts#chainAuditReport` — find live readers; does the report change acceptance or price?
- `src/farmbench/engine/food-safety.ts#residueTestOutcome` — does lineage influence the residue outcome?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit certification premiums, IP contract documentation or general herd health except where a traceability-backed sale directly changes them. The lens is whether lineage and custody records are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
