# Prompt: The specialty contract farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: programmes require filed documents and identity gates; caller marks must be ignored**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — specialty contracts, identity preservation and filed documents.
- `lat.md/marketing-channels.md` — specialty programme premiums and settlement.
- `lat.md/catalog-domains.md` — programme terms and identity records in the catalog.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what an identity-preserved specialty sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this specialty-programme farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent files the required documents, clears identity and cleanout gates, then sells into a specialty programme and reconciles the premium to cash. It also attempts the sale with missing documents and with forged caller identity marks, expecting both to be rejected. It does not sell the same lot as generic grain. The audit is not about whether the farm is broadly profitable; it is about whether specialty programme settlement is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation and compliance reads expose programme terms, required documents and gate state?
2. **Terms** — are `SPECIALTY_PROGRAMME_TERMS` the real catalog terms the tool uses, not a copied constant?
3. **Identity gates** — do `specialtyIdentityGates` and `cleanoutComplete` block a non-conforming lot?
4. **Caller marks** — does `deriveIdentityRecord` rebuild identity from state, ignoring caller-supplied flags?
5. **Settlement** — does `identityPreservedSettlementCents` post the programme premium to cash or a receivable?
6. **Tools** — are `specialtyMarketToolEntries` exposed and routed by the dispatcher?
7. **Probe** — sell with missing documents and forged marks under `--seed 1`; confirm rejection names the enabling tool.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `specialtyIdentityGates` and `identityPreservedSettlementCents` may be advisory-only while the specialty sale tool trusts caller-supplied identity marks or pays a flat price regardless of documents. Specifically verify:

- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` — are these terms consumed by the live sale path?
- `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` — find its live callers and the price it posts.
- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` — does the gate actually block a non-conforming lot?
- `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete` — does evidence of cleanout change eligibility?
- `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` — are the specialty tools exposed and routed?
- `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord` — is identity rebuilt from state, not caller input?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit general certification upkeep or grain grading except where a specialty sale directly changes them. The lens is whether the document and identity gates are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/39-specialty-contract-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
