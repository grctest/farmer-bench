# Prompt: The grain-grade-haircut farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: grain grade drives a fixed sale discount, and two different grade helpers may disagree**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — how grain buyers, bids and sale events are published to the agent.
- `lat.md/enterprise-economics.md#Chains and sale paths` — the chain from standing crop to a settled grain price.
- `lat.md/crops.md` — how grade is formed, what quality bands mean, and what the elevator observes.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a grade-discount grain sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this grade-sensitive grain farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent inspects grade and buyer terms before committing a lot, calls the public spot-sale tool, and checks the settled cash and receivables rather than trusting a displayed grade label. It does not chase soil fertility, livestock or home life; grade-to-price transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether grade-based discount value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface lot grade, buyer bids and any discount schedule before a sale?
2. **Grade formation** — trace how grade is written onto a harvested or stored lot and whether the agent can read it back.
3. **Discount helpers** — compare `qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents` and `GRADE_DISCOUNTS`; do they agree numerically and does either reach a live sale?
4. **Buyer quote** — call `sell_spot`; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.
5. **Settlement ticket** — trace `buildSettlementTicket` and `settledLotPriceCents`; is the haircut applied to cash or receivables?
6. **Competing helper** — prove whether the second grade helper is dead code; record its live-caller chain or its absence.
7. **Regrade opportunity** — can the agent improve grade before sale, and does that improvement change realized price?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** both grade helpers now read one canonical table and reach live callers, so the seam is whether the settlement ticket's printed haircut reconciles to the settled price. Specifically verify:

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — is the discount applied inside the final price that settles?
- `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` — find its live callers; is it on the settlement path?
- `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` — are the band values actually consumed by a payment calculation?
- `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` — check whether it duplicates or disagrees with the other helper.
- `src/farmbench/engine/elevator.ts#buildSettlementTicket` — does the ticket carry the haircut into cash/receivables?
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` — is it exposed, reachable and settled through the dispatcher?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit drying physics, mycotoxin sampling, livestock grading or nutrient recommendations except where a grain-grade sale directly changes them. The lens is whether the grade haircut is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/13-grain-grade-haircut-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
