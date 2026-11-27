# Prompt: The macro-coupling farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg.** The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md` — how macro price coupling is meant to move input quotes and margins.
- `lat.md/catalog-domains.md` — which catalog domains own reference prices and their provenance.
- `lat.md/validity.md` — how to prove a quoted pass-through is real and probe-backed.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a macro-coupled sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this macro-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tracks commodity moves, reads the beta-adjusted input quotes, and decides when selling still nets a profit after coupled input costs. It does not run livestock or equipment programs — commodity-to-input pass-through is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether macro-coupled sale value is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — can the agent see commodity prices and input quotes together before deciding on a sale?
2. **Beta table** — does `MACRO_COUPLING_BETAS` define real per-input betas, and is the energy leg hard-coded to zero (the named suspect seam)?
3. **Reference move** — does `commodityReferenceMovePct` compute a seeded move from the actual evening close?
4. **Adjusted quote** — does `macroAdjustedUnitPriceCents` apply the beta to the real supplier quote?
5. **Calibration** — does `FSA_CALIBRATED_REFERENCE_CENTS` provide a calibrated baseline that the coupling builds on?
6. **Live wiring** — is the input-market quote path actually called during the season, not just an exported helper?
7. **Caller-price rejection** — is a caller-supplied macro-adjusted price rejected in favour of the engine quote?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the adjusted cost landing in cash, receivables, NAV or buyer standing, or is the coupling cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the energy leg of macro coupling may be hard-coded to zero, leaving diesel and chemical input quotes half-wired. Specifically verify:

- `src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS` — are the betas real and is the energy leg hard-coded to zero (the named suspect seam)?
- `src/farmbench/engine/input-market.ts#commodityReferenceMovePct`, `#macroAdjustedUnitPriceCents` — do commodity moves pass through to the live input quote with callers?
- `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS` — is the calibrated reference actually used in the coupling path?
- `src/farmbench/engine/markets.ts#marketPrice` — does the commodity reference come from a real evening close?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop yields, livestock or machinery except where a macro-coupled sale directly changes them. The lens is whether commodity-to-input beta pass-through is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/macro-coupling-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
