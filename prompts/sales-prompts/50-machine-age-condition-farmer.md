# Prompt: The machine-age-condition farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: hours proxy for age and stable full-condition value; check whether repairs compound NAV**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — engine hours, condition, repairs and machine valuation.
- `lat.md/scoring.md` — how machine value is rolled into scored NAV.
- `lat.md/validity.md` — whether stale or uncalibrated valuations are flagged as invalid evidence.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what an age-and-condition machine valuation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this repair-and-resale farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent logs engine hours, repairs a used machine to improve condition, rechecks full-condition value and age depreciation, and sells it to see whether the repair spend is recovered in NAV. It does not chase auctions specifically, crop marketing or home life; age/condition-to-value transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether machine value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface engine hours, condition and full-condition value before a decision?
2. **Age proxy** — `machineAgeYears`: does it derive age from hours, and is the result used anywhere beyond display?
3. **Depreciation** — `AUCTION_AGE_DEPRECIATION_PER_YEAR`: does age actually reduce realized price at settlement?
4. **Condition baseline** — `fullConditionValueCents` and `USED_MACHINE_CONDITION`: does the used baseline stay stable as hours accrue?
5. **Repair effect** — does a repair improve condition and condition-scaled resale value in live state?
6. **NAV aggregation** — trace `collectRawSums`; does the repaired machine value enter the machinery bucket?
7. **Sale settlement** — call the machine sale tool; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `machineAgeYears`, `fullConditionValueCents`, `USED_MACHINE_CONDITION` and `AUCTION_AGE_DEPRECIATION_PER_YEAR` may only decorate an estimate while `collectRawSums` uses purchase cost, so repairs never compound NAV. Specifically verify:

- `src/farmbench/engine/machinery.ts#machineAgeYears`, `#fullConditionValueCents`, `USED_MACHINE_CONDITION`, `AUCTION_AGE_DEPRECIATION_PER_YEAR` — find live callers for each.
- `src/farmbench/engine/scoring.ts#collectRawSums` — does the machinery bucket use condition-scaled value or stale book value?
- `src/farmbench/validity/gates.ts#evaluateValidityGates` — are age/condition valuation helpers gated by validity checks that could make them advisory-only?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit machinery auction noise, implement depreciation or field operations except where age and condition directly change machine value. The lens is whether age/condition valuation is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/50-machine-age-condition-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
