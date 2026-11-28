# Prompt: The revenue-protection-guarantee farmer

You are auditing FarmBench for agentic readiness under **one narrow sales lens: the calibrated RMA revenue-protection profile turns projected price, harvest price and APH into a single authority-bound indemnity that reaches cash**. The purpose is to find out whether the published revenue guarantee is actually settled, not a calibration table nobody calls.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — APH coverage and premium share.
- `lat.md/information-programs.md#Insurance` — policy, notice and indemnity rules.
- `lat.md/finance-night.md#Insurance and payroll` — Night indemnity posting.
- `lat.md/validity-evidence.md` — calibrated reference sources and evidence.
- `lat.md/finance.md#Ledger` — single posting and reconciliation.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent running a full 365-day season with one narrow revenue stream at a fixed seed (for example `--seed 1`). Trace exposure, gating, settlement and recurrence through the public tool surface; do not invoke a live model provider without explicit operator authorization. Treat every documented mechanic as suspect until a live caller and a cash posting are found.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does status expose the coverage ladder, producer premium, projected price, APH basis and the claim deadline before purchase?.
2. **Authority** — do `RMA_CROP_PROFILES`, `rmaProducerPremiumCentsPerAcre` and `rmaHarvestPriceCentsPerBu` derive price and premium from the catalog, with a caller-supplied price or APH rejected?.
3. **APH basis** — does `aphYieldFromHistory` average documented years and short histories without letting a caller inflate the guarantee?.
4. **Timeliness and dedupe** — does `rmaClaimTimeliness` and the policy claim key allow exactly one earned indemnity per year across a multi-day loss?.
5. **Outcome** — does the day-365 Night pass post one state-derived cash indemnity while a missed deadline, over-reported acres or duplicate notice pays nothing?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a calibrated revenue-protection profile with no settlement caller, or a harvest price used only in a notice, is a finding. Specifically verify:

- `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`, `src/farmbench/engine/calibrated-finance.ts#rmaProducerPremiumCentsPerAcre`, `src/farmbench/engine/calibrated-finance.ts#rmaHarvestPriceCentsPerBu`, `src/farmbench/engine/calibrated-finance.ts#rmaClaimTimeliness` — that the published profile is live.
- `src/farmbench/engine/insurance-engine.ts#indemnityCents`, `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory`, `src/farmbench/engine/finance/insurance-night.ts`, `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` — that the guarantee is reachable and settled once.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/revenue-protection-guarantee-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe.
