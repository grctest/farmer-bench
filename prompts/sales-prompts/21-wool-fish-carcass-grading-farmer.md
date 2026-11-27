# Prompt: The wool-fish-carcass-grading farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: lot grades and dressing yields set animal-product value; check which products and grading paths actually exist**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — wool, fish and carcass enterprises and their products.
- `lat.md/enterprise-economics.md` — grade-based pricing and dressing-yield settlement.
- `lat.md/catalog-domains.md` — which animal products are actually catalogued and saleable.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what an animal-product grade sale is supposed to be able to do.

## 2. Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this animal-product farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent raises animals for wool, fish and carcass output, grades lots, and verifies that grade and dressing yield change realized cash. It does not audit dairy, honey or crop sales; animal-product grade-to-price transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether animal-product value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` expose wool, fish and carcass lots with grade and dressing yield before sale?
2. **Product existence** — verify each documented product is in the catalog and reachable by a public sale tool; a documented-but-missing product is a finding.
3. **Wool price** — trace `WOOL_CENTS_PER_LB`; is the rate actually applied to a settled payment?
4. **Fish grade** — find live callers of `fishGrade`; does the grade change price or buyer acceptance?
5. **Grade multipliers** — check `gradeMultiplier` and `GRADE_MULTIPLIERS`; are they consumed by animal-product sales?
6. **Processor acceptance** — trace `processorDeliveryAcceptance`; does rejection or yield dockage reduce cash?
7. **Dressing yield** — under `--seed 1`, compare lots with different yields; the price gap must be real.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `fishGrade` and `GRADE_MULTIPLIERS` may exist without any live animal-product sale path, and `WOOL_CENTS_PER_LB` may be a catalog constant never settled. Specifically verify:

- `src/farmbench/engine/animal-enterprises.ts#WOOL_CENTS_PER_LB` — find live callers; is the rate on a payment path?
- `src/farmbench/engine/animal-enterprises.ts#fishGrade` — is this grade reachable through a public tool?
- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` — does it apply to wool, fish and carcass sales?
- `src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS` — are the band values actually read?
- `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` — does rejection reduce cash or only log a notice?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit dairy components, egg shells or general herd nutrition except where an animal-product sale directly changes them. The lens is whether animal-product grades and dressing yields are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/21-wool-fish-carcass-grading-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
