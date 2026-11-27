# Prompt: The hunting-lease-easement farmer

You are auditing FarmBench for agentic readiness under **one narrow sales lens: annual conservation easements and hunting leases pay into named ledger accounts, remove acres from cropping, enforce duty days and claw back on early exit**. The purpose is to find out whether land-enterprise income is a real enterprise rather than a flat cash grant.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Reconsidered land enterprises` — easements and hunting leases and their boundaries.
- `lat.md/land-water.md#Leases` — lease notice and duty obligations.
- `lat.md/crops.md#Crop development` — what committed acres remove from cropping.
- `lat.md/finance.md#Ledger` — named accounts and clawback postings.
- `lat.md/tool-catalog.md#Crop and animal expansion` — the land-enterprise tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent running a full 365-day season with one narrow revenue stream at a fixed seed (for example `--seed 1`). Trace exposure, gating, settlement and recurrence through the public tool surface; do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does status expose the two published bands, committed acres and the day-90 and day-120 duties?.
2. **Enrollment** — does enrollment book cash into `gov_payments` and `other_income` and set `field.enterpriseUse`?.
3. **Acre removal** — does `croppingAcresForLandEnterprise` fully commit fields so agronomy skips crop development?.
4. **Termination** — does termination apply the 0.2 clawback and clear the field, and is a missed duty observable?.
5. **Outcome** — does a fixed-seed year show real cash and NAV with no double-pay and forged per-acre rates ignored?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES`, `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`, `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise` — that enrollment and exit are real mutations.
- `src/farmbench/engine/land-enterprises.ts#croppingAcresForLandEnterprise`, `src/farmbench/engine/land-enterprises.ts#landEnterpriseAlerts` — that acres and duties reach the simulation and the agent.
- `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` — that the actions are exposed with complete schemas.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/hunting-lease-easement-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
