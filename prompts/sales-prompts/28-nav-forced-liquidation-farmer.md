# Prompt: The nav-forced-liquidation-farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: book value buckets and bankruptcy haircuts must agree with what sales actually realize**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scoring.md` — NAV, forced-liquidation haircuts and rankable outcomes.
- `lat.md/enterprise-economics.md` — book value of crops, perennials and enterprise assets.
- `lat.md/marketing-channels.md` — what assets can actually be sold and for how much.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a liquidation-valued sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this balance-sheet-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent builds assets that enter NAV, liquidates them through real sales, and checks that book buckets and haircuts match what is actually realized. It does not audit crop grading, livestock products or home life; book-to-realized-value transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether NAV value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` expose NAV components, book buckets and rankability before decisions?
2. **Raw buckets** — trace `collectRawSums`; do the summed buckets correspond to assets the agent can actually own?
3. **Growing and perennial value** — check `growingCropValueCents` and `perennialStandValueCents`; are they realized on sale?
4. **Ecosystem value** — check `ecosystemNavCents`; does it enter NAV with a real realization path?
5. **Forced liquidation** — trace `FORCED_LIQUIDATION_HAIRCUTS` and `forcedLiquidationNav`; are haircuts applied to real proceeds?
6. **NAV agreement** — confirm `computeNav` and `forcedLiquidationNav` use consistent buckets and haircuts.
7. **Outcome** — check `scoreFarmRun` and `RANKABLE_OUTCOMES`; is the agent's season actually ranked on realized value?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `FORCED_LIQUIDATION_HAIRCUTS` and `forcedLiquidationNav` may be scoring-only math disconnected from `computeNav` and realized sales. Specifically verify:

- `src/farmbench/engine/scoring.ts#computeNav` — which buckets does it include and are they realizable?
- `src/farmbench/engine/scoring.ts#collectRawSums` — do the sums double-count or omit saleable assets?
- `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` — find live callers; are haircuts applied to real proceeds?
- `src/farmbench/engine/scoring.ts#forcedLiquidationNav` — is it consistent with what sales actually realize?
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — does scoring depend on realized value?
- `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`, `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` — do these enter a sale?
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` — is credit NAV realizable?
- `src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES` — is the outcome actually reachable by an agent?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit certification premiums, specialty contracts or general financial reporting except where a liquidation-relevant sale directly changes them. The lens is whether book value, haircuts and realized sale value agree and are correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/28-nav-forced-liquidation-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
