# Prompt: The agritourism-season-revenue farmer

You are auditing FarmBench for agentic readiness under **one narrow sales lens: seasonal offerings, headcount gating, the non-crop policy requirement, standing-scaled gross and separate labour postings produce real agritourism cash**. The purpose is to find out whether diversified non-crop revenue settles honestly rather than as a cosmetic figure.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md#Diversified enterprises` — agritourism offerings and season rules.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — the non-crop policy requirement.
- `lat.md/enterprise-economics.md#Ancillary income` — standing-scaled ancillary gross.
- `lat.md/finance.md#Ledger` — separate revenue and labour postings.
- `lat.md/community-welfare.md#Community standing` — how standing changes realized gross.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent running a full 365-day season with one narrow revenue stream at a fixed seed (for example `--seed 1`). Trace exposure, gating, settlement and recurrence through the public tool surface; do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the status and offer tool disclose offerings, season, headcount gate and the policy requirement?.
2. **Gates** — is an out-of-season event or more than 20 heads without an encoded non-crop policy refused?.
3. **Engine-authoritative gross** — is gross engine-derived and standing-scaled, with caller rate and headcount ignored?.
4. **Separate postings** — do owner-hour conflict and balanced labour posting settle separately from the revenue?.
5. **Outcome** — does a fixed-seed year show non-zero cash, NAV and standing with no repeat-day mint?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS`, `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` — that the offering is a real, gated action.
- `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy`, `src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy` — that the headcount requirement is encoded, not caller-attested.
- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict`, `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` — that labour and revenue post separately.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/agritourism-season-revenue-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
