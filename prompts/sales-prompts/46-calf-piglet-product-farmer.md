# Prompt: The calf-piglet-product farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: catalog product coverage for young stock; beef-calf and piglet rows both exist and must settle to cash**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — young-stock cohorts and how calf or piglet animals are represented.
- `lat.md/catalog-domains.md` — which livestock product rows exist in the catalog and how they are loaded.
- `lat.md/enterprise-economics.md` — the chain from an animal product row to a settled sale.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a young-stock product sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this young-stock farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent raises a cow-calf and a piglet cohort, looks up the catalog product for each, calls the public livestock-product sale tool, and checks that the right species and price settle to cash. It does not chase grain marketing, crop fertility or home life; young-stock product coverage is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether young-stock product value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface saleable young-stock animals and their catalog product ids?
2. **Catalog lookup** — compare `beef-calf` and any piglet row in `src/farmbench/catalog/data/products/livestock.json`; is a product id available for each species?
3. **Species mapping** — trace `speciesForLivestockProduct`; does an unmapped piglet id resolve, fall back to beef-calf, or silently no-op?
4. **Grade outcome** — `gradeMultiplier`: does young-stock grade change the quote, and does it reach settlement?
5. **Sale call** — call `sellLivestockProduct` through the dispatcher; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.
6. **Animal mutation** — does the sale remove the correct animals from the correct species cohort?
7. **Settlement ticket** — trace cash or receivable posting and any buyer-standing effect for each species.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `speciesForLivestockProduct` may map only catalogued species, so a piglet sale silently no-ops or misroutes to the beef-calf row, while `gradeMultiplier` decorates a quote that settlement ignores. Specifically verify:

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `#speciesForLivestockProduct` — is the species mapping exhaustive over live animals?
- `src/farmbench/catalog/data/products/livestock.json` livestock rows — is there a `beef-calf` row and is there any piglet row? Record any missing coverage.
- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` — find its live callers; is it on the settlement path for animal products?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit feed conversion, herd breeding genetics or cull-cow pricing except where a young-stock product sale directly changes them. The lens is whether young-stock product sales are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/46-calf-piglet-product-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
