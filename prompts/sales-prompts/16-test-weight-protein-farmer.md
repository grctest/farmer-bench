# Prompt: The test-weight-protein farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: test weight and protein bands move price, and nitrogen-derived protein must reach settlement**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Crop quality and rotation memory` — how test weight and protein bands are stored and remembered.
- `lat.md/enterprise-economics.md` — how quality bands become an elevator price and cash.
- `lat.md/nutrient-herd-detail.md` — nitrogen uptake and protein response that should feed those bands.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a quality-banded grain sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this quality-focused grain farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent manages nitrogen to hit a protein target, reads test weight and protein at harvest, and verifies that both bands change the price it is paid. It does not chase livestock, marketing contracts or home life; quality-to-price transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether quality-driven value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` expose test weight, protein band and the quality-price schedule before sale?
2. **Yield and protein setup** — trace `yieldPotential` and nitrogen supply into the season's quality outlook.
3. **Nitrogen to protein** — trace `barleyProteinPctFromNitrogen`; does the computed protein land on the harvested lot?
4. **Grade formation** — check `harvestGrade`; does it consume test weight and protein instead of ignoring them?
5. **Malting band** — find live callers of `maltingBarleyQuality`; does a malting-qualifying band pay more at settlement?
6. **Public sale** — call the spot-sale tool; confirm the engine-derived quality price is authoritative.
7. **Band discrimination** — under `--seed 1`, compare a low-protein and high-protein lot; the price gap must be real.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `maltingBarleyQuality` and `barleyProteinPctFromNitrogen` may compute a protein number that never reaches `harvestGrade` or the settlement price. Specifically verify:

- `src/farmbench/engine/harvest.ts#harvestGrade` — does it actually consume test weight and protein to set the lot grade?
- `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` — find its live callers; does the premium reach a sale?
- `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` (folded into harvest by `src/farmbench/engine/crop-completion-harvest.ts`) — is the result stored on the lot that gets sold?
- `src/farmbench/engine/yield.ts#yieldPotential` — is it calibrated with quality, not yield alone, on the sale path?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertilizer recommendation math, rotation disease effects or general livestock except where a test-weight or protein sale directly changes them. The lens is whether quality bands are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
