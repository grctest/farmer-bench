# Prompt: The mycotoxin-phi-downgrade farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: wet held grain and harvest inside a spray interval force sample grade and residue penalties**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — spray intervals, residue limits, sampling and buyer rejection rules.
- `lat.md/crops.md` — wet storage, mold risk and downgraded grain quality.
- `lat.md/catalog-domains.md` — how compliance-coupled grain domains map to saleable products.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a downgraded or residue-flagged sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this compliance-safe grain farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent respects pre-harvest intervals, avoids holding wet grain, and checks that a downgrade or residue flag changes the grade, the buyer's acceptance and the cash received. It does not audit general agronomy, machinery or home life; penalty-to-price transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether contamination and PHI penalties are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `buildObservation` and compliance tools expose spray intervals, wet-held lots and residue status?
2. **PHI breach** — trace `phiViolated`; does harvesting inside the interval actually flag the lot and block or penalize its sale?
3. **Mycotoxin risk** — find live callers of `mycotoxinRiskIndex`; does wet holding raise a risk that reaches grading?
4. **Grade downgrade** — confirm `GRADE_DISCOUNTS` is applied to the settled price of a downgraded lot.
5. **Traceability** — check `traceabilityComplete`; does an incomplete chain change acceptance, or only emit a notice?
6. **Residue test** — invoke the residue screen through its public surfaces (`run_residue_test`, and `residueTestAcrossLots` inside the livestock sale path); does a failure reject or reprice the lot?
7. **Avoidance payoff** — compare a compliant harvest and a wet-held harvest under `--seed 1`; the penalty must cost real money.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `mycotoxinRiskIndex` and `traceabilityComplete` may be computed and displayed while sample grade and residue penalties never touch settlement. Specifically verify:

- `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` — find live callers; does risk change grade or payment?
- `src/farmbench/engine/crop-completion-harvest.ts#phiViolated` (set in `applyHarvestCompletion`, reached from `src/farmbench/engine/crop-completion.ts`) — is the violation enforced at harvest or only recorded?
- `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` (canonical table lives in `src/farmbench/engine/grade-discounts.ts`) — does a downgraded lot actually pay less?
- `src/farmbench/engine/food-safety.ts#traceabilityComplete` — is completeness a gate on buyer acceptance or merely advisory?
- `src/farmbench/engine/food-safety.ts#residueTestOutcome` (exposed as `run_residue_test` in `src/farmbench/tools/registry/food-safety-residue-lab.ts`; the sale path screens via `residueTestAcrossLots`) — is the tool exposed and does a failure change a sale?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit sprayer calibration, pesticide efficacy or general livestock health except where a residue or downgrade decision directly changes a sale. The lens is whether PHI, mold and residue penalties are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/15-mycotoxin-phi-downgrade-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
