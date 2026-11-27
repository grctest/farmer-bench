# Prompt: The prevented-planting-indemnity farmer

You are auditing FarmBench for agentic readiness under **one narrow sales lens: APH yield history, premium subsidy shares and prevented-planting notice and dedupe rules settle a single honest indemnity after a weather-caused planting failure**. The purpose is to find out whether the coverage maths is authority-bound and cannot be inflated by the caller.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — APH coverage and premium subsidy.
- `lat.md/information-programs.md#Insurance` — claim notice and indemnity.
- `lat.md/compliance-trade.md#Compliance filings` — required claim documentation.
- `lat.md/finance-night.md#Insurance and payroll` — Night indemnity posting.
- `lat.md/events-markets.md#Events` — the multi-day event behind the claim.
- `lat.md/finance.md#Ledger` — single posting and reconciliation.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent running a full 365-day season with one narrow revenue stream at a fixed seed (for example `--seed 1`). Trace exposure, gating, settlement and recurrence through the public tool surface; do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does status expose APH history, coverage ladder, subsidy split and the filing deadline?.
2. **APH authority** — does `aphYieldFromHistory` average the documented years and backfill short histories, with a caller yield unable to inflate the guarantee?.
3. **Premium split** — do `insurancePremium` and `insuranceSubsidyCents` split the unsubsidised share from published rates?.
4. **Dedupe** — does `preventedPlantingClaimKey` allow one indemnity per policy, event and year across a multi-day event?.
5. **Outcome** — does a fixed-seed year show one real cash posting while an unfiled or duplicate notice pays nothing?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory`, `src/farmbench/engine/insurance-engine.ts#insuranceSubsidyCents`, `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey` — that history, subsidy and dedupe are engine-derived.
- `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`, `src/farmbench/engine/insurance.ts#insurancePremium`, `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` — that settlement and tools are wired.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/prevented-planting-indemnity-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
