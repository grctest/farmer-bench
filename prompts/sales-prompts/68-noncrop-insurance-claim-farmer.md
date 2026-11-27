# Prompt: The noncrop-insurance-claim farmer

You are auditing FarmBench for agentic readiness under **one narrow sales lens: policy encode/decode, the 80% coinsurance requirement and the 30-day claim-notice rule turn a damaged bin or structure into a real, bounded indemnity**. The purpose is to find out whether non-crop coverage is enforceable rather than decorative.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — policy terms and coinsurance.
- `lat.md/information-programs.md#Insurance` — claim notices and indemnity.
- `lat.md/finance-night.md#Insurance and payroll` — where a claim posts at Night.
- `lat.md/events-markets.md#Event magnitude and breadth` — the priced magnitude that bounds recovery.
- `lat.md/finance.md#Ledger` — single indemnity posting.
- `lat.md/tool-catalog.md#Money and risk` — the insurance tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent running a full 365-day season with one narrow revenue stream at a fixed seed (for example `--seed 1`). Trace exposure, gating, settlement and recurrence through the public tool surface; do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Policy integrity** — does the policy round-trip through encode and decode, and does status expose sum insured, coverage share and notice day?.
2. **Coinsurance** — does a bin at half the 80% requirement recover only the documented fraction via `coinsurancePenaltyFactor`?.
3. **Notice window** — does `claimNoticeMet` enforce 30 days, with a caller attestation unable to waive the deadline?.
4. **Bounded recovery** — is the indemnity capped by the priced event magnitude rather than a caller loss figure?.
5. **Outcome** — does a fixed-seed year show one real cash posting and no duplicate claim?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy`, `src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy`, `src/farmbench/engine/non-crop-insurance.ts#COINSURANCE_REQUIRED_PCT` — that policy terms are authoritative.
- `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet`, `src/farmbench/engine/non-crop-insurance.ts#CLAIM_NOTICE_DAYS`, `src/farmbench/engine/non-crop-insurance.ts#coinsurancePenaltyFactor` — that the gates and haircut are live.
- `src/farmbench/engine/events-breadth.ts#eventMagnitude` — that recovery is bounded by priced magnitude.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/noncrop-insurance-claim-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
