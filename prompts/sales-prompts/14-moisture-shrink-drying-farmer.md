# Prompt: The moisture-shrink-drying farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: shrink and drying fees take the wet-grain money while the published moisture-discount helpers may be dead**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md` — elevator settlement, shrink, drying charges and net grain proceeds.
- `lat.md/catalog-domains.md` — grain domain classification and which catalog entries are saleable.
- `lat.md/crops.md` — harvest moisture, drydown and stored-quality effects on saleable bushels.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a moisture-adjusted grain sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this wet-grain-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent measures harvest moisture, decides whether to dry or sell wet, and reconciles the ticket's shrink and drying charges against the bushels and cash it actually receives. It does not audit general nutrient management, livestock or home life; moisture-to-money transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether moisture-driven value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface moisture, shrink and drying terms before the agent markets a lot?
2. **Harvest moisture** — trace `drydownMoisture` from field conditions into the lot and check whether the agent can observe it.
3. **Published discount helpers** — find live callers for `moistureDiscountCents`; is it used anywhere in a real sale?
4. **Drying decision** — call `estimateDrying` and `grainGradeAfterDrying`; do they change the lot's state, grade and eventual price?
5. **Shrink and fees** — trace `elevatorScaleShrink` and `elevatorDryingFeeCents` into the settlement ticket and net cash.
6. **Ticket reconciliation** — does `buildSettlementTicket` deduct shrink weight and drying cents from the amount actually paid?
7. **Dry-versus-wet choice** — compare the two routes under `--seed 1`; both must settle real cash, not just print a notice.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `moistureDiscountCents` and `drydownMoisture` may be published with no live caller while shrink and drying fees alone move money. Specifically verify:

- `src/farmbench/engine/elevator.ts#elevatorScaleShrink` — is the shrink weight deducted from paid bushels on a live settlement path?
- `src/farmbench/engine/elevator.ts#elevatorDryingFeeCents` — does the fee reach cash/receivables, or is it only reported?
- `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` (imported by `src/farmbench/engine/drying.ts`) — find live callers; does drying actually regrade a sellable lot?
- `src/farmbench/engine/drying.ts#estimateDrying` — is it reachable from a tool before the sale, and does it feed the decision?
- `src/farmbench/engine/harvest.ts#moistureDiscountCents` — its only caller is `moistureSettlementPreview` (`src/farmbench/engine/harvest.ts`) feeding the observation/logistics preview; does any settlement charge it?
- `src/farmbench/engine/harvest.ts#drydownMoisture` (the calibrated field model is `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`) — is its result consumed by settlement or only displayed?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit storage structure engineering, mycotoxin sampling or general fertility except where a moisture-driven sale directly changes them. The lens is whether shrink, drying and moisture effects are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/14-moisture-shrink-drying-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
