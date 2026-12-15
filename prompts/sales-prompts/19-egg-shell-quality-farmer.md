# Prompt: The egg-shell-quality farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: shell quality scales egg revenue while a guide-matrix premium may never reach price**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — poultry, egg grading and egg product sales.
- `lat.md/community-welfare.md#Housing and pasture` — housing guide matrix and range premiums.
- `lat.md/enterprise-economics.md` — how egg quality multipliers become cash.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a shell-quality egg sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this egg-quality farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent manages housing and ranging conditions, checks shell quality before marketing eggs, and verifies that better shells and guide-compliant housing increase the cash received. It does not audit dairy, honey or crop sales; shell-to-price transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether egg-quality value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` expose shell quality, housing tier and egg sale terms before marketing?
2. **Shell quality** — trace `eggShellQualityMultiplier`; does it change the payable egg price?
3. **Grade multiplier** — check `gradeMultiplier` on the sale path; is the shell grade actually consumed?
4. **Housing guide** — find live callers of `HOUSING_GUIDE_MATRIX` and `eggPremiumMultiplierFor`; does guide compliance pay?
5. **Range premium** — check `RANGE_EGG_PREMIUM_PCT`; is it applied to eggs sold, or only scored on paper?
6. **Public sale** — invoke the livestock/egg sale tool; confirm the engine-derived quote is used and caller prices rejected.
7. **Quality payoff** — under `--seed 1`, compare broken and intact shells; the revenue gap must be real.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `eggPremiumMultiplierFor` and `RANGE_EGG_PREMIUM_PCT` may be guide-matrix scoring that never reaches `eggShellQualityMultiplier` or `gradeMultiplier` in settlement. Specifically verify:

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier` — does it feed the paid price?
- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` — is the egg grade consumed by the sale path?
- `src/farmbench/engine/grazing.ts#RANGE_EGG_PREMIUM_PCT` — find live callers; an uncalled premium is a defect.
- `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` with `eggPremiumMultiplierFor` — is the guide premium on any live sale path?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit overall poultry health, feed conversion or dairy components except where an egg sale directly changes them. The lens is whether shell quality and guide premiums are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
