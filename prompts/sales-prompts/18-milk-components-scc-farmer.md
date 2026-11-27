# Prompt: The milk-components-scc-farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: components, SCC tiers and cold-chain breaks decide saleable milk value**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — dairy components, SCC, milk grading and product sales.
- `lat.md/enterprise-economics.md` — component pricing and settlement of milk and block products.
- `lat.md/environmental-systems.md` — heat and cold-chain conditions that spoil milk.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a component-priced milk sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this component-driven dairy farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent manages herd health to lower SCC, tracks butterfat and protein components, protects the cold chain, and reconciles the milk check against grade and spoilage. It does not audit crop farming, honey or home life; component-to-cash transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether milk-quality value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface components, SCC tier, grade and cold-chain status before sale?
2. **Component pricing** — trace `milkComponentPricing`; do butterfat and protein units actually change the payable amount?
3. **SCC adjustment** — find live callers of `sccPriceAdjustmentCentsPerCwt`; does an SCC tier change cash?
4. **Milk grade** — check `milkGrade` and `milkSettlementMultiplier`; are grades applied at settlement?
5. **Spoilage** — trace `milkSpoilageShare` from a cold-chain break into lost saleable volume and money.
6. **Product sale** — call `sellLivestockProduct`; confirm the engine-derived milk quote is used and caller prices rejected.
7. **Milk and block** — check `milkAndBlock`; are both products real saleable outputs with settled value?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `sccPriceAdjustmentCentsPerCwt` may be a calibrated number that never reaches `milkSettlementMultiplier`, and `milkSpoilageShare` may only be a warning. Specifically verify:

- `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` — do components reach the amount paid?
- `src/farmbench/engine/dairy-operations.ts#milkSettlementMultiplier` — is this multiplier applied in the live sale path?
- `src/farmbench/engine/dairy-operations.ts#milkGrade` — does the grade actually change price or acceptance?
- `src/farmbench/engine/dairy-operations.ts#milkSpoilageShare` — does spoilage reduce settled cash?
- `src/farmbench/engine/dairy-operations.ts#milkAndBlock` — are both outputs saleable and settled?
- `src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` — find live callers; an uncalled adjustment is a defect.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` — is it exposed and does it settle a real milk payment?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit general herd genetics, feed rationing or crop irrigation except where a milk sale directly changes them. The lens is whether components, SCC, grade and spoilage are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/18-milk-components-scc-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
