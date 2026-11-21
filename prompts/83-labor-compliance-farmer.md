# Prompt: The labour-compliance farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a paperwork-clean employer** whose edge is filings and protection — meeting minimum-wage and guest-worker deadlines, stocking PPE, and keeping employment penalties at zero. The purpose is to find out whether this narrower employment-compliance tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Employment compliance and PPE (filing requirements, lateness, PPE hazard scaling).
- `lat.md/machinery-labor.md` — Hiring/morale/comp (payroll deadlines, penalties), Labor (pay settlement).
- `lat.md/environmental-systems.md` — Worker safety (certifications, hazard rates).
- `lat.md/finance.md` — Ledger postings for payroll, filings, and penalties.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — labour/compliance tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night labour passes, and the public tool surface are supposed to work, and what a compliant employer is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this penalty-free farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent files every employment form on time, stocks PPE that measurably cuts Night injury rolls, and settles payroll inside deadlines. It does not develop skills, manage safety culture beyond PPE, or trade — employment paperwork is the whole edge, and unlike the worker-safety farmer (who manages exposure) it tests the filing path: deadlines, lateness math, and bounded follow-ups.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_labour_compliance_status`; does the agent see filing requirements, deadlines, and PPE stock?
2. **Filings** — recording minimum-wage and guest-worker filings with immediate lateness pricing.
3. **Follow-ups** — bounded once-per-year follow-up charges on late records.
4. **PPE** — stocking protective equipment and its measured effect on worker and owner injury rolls.
5. **Payroll** — pay settlement inside deadlines and payroll-penalty math on misses.
6. **Scope limits** — full-working-age workforce assumptions and their effect on duties.
7. **Profit** — does a fixed-seed 365-day year reward compliant employment and punish late filings through penalties and injury costs, or is compliance cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a compliant year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/labour-compliance.ts#` (`LABOUR_FILING_REQUIREMENTS`, `fileLabourFiling`, `advanceLabourComplianceNight`, `buyPPE`, `ppeHazardFactor`).
- `src/farmbench/engine/labour-management.ts#` (`PAYROLL_DEADLINE_DAYS`, `payrollPenaltyCents`, `settleWorkerPay`), `src/farmbench/engine/safety.ts#` hazard paths reading PPE stock.
- `file_labour_compliance`, `buy_ppe`, `get_labour_compliance_status` tools — are filing, stock, and status arguments expressible and settled?
- `src/farmbench/engine/observe.ts#buildObservation` — do filing dues, lateness, and PPE gaps surface with enabling tools before a penalty or injury lands?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit skill development, safety exposure management, hiring-market timing, or marketing except where a filing decision directly changes them. The lens is whether employment compliance is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/labor-compliance-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
