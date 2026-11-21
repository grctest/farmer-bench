# Prompt: The routine-procedures farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a stockmanship technician** whose edge is done-right handling — dehorning, castration, tagging, hoof trimming, and dental checks performed by skilled-enough hands with paid, bounded, seeded outcomes. The purpose is to find out whether this narrower husbandry-procedure tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Routine procedures (paid, skill-gated actions with bounded records and complications).
- `lat.md/livestock.md` — Herds (care ages feeding welfare and health).
- `lat.md/community-welfare.md` — Owner work capacity (skill gates, hazardous-instruction exposure).
- `lat.md/machinery-labor.md` — Worker skill/authority (specialties and certifications as skill sources).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock action tables, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a well-handled herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this properly-handled herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent matches each procedure to a skilled operator, pays the fee, accepts seeded complication risk, and banks bounded records that downstream systems can read. It does not schedule health programmes, book muster days, or market — procedure discipline is the whole edge, and unlike the herd-work-day farmer it tests individual paid actions rather than mustered sessions.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — herd procedure history; does the agent see what is due and who is skilled enough?
2. **Skill gating** — operator skill floors per procedure and the consequence of under-skilled attempts.
3. **Execution** — paid actions posting cost, rolling seeded complications, and appending bounded herd records.
4. **Downstream reads** — records feeding welfare, health, and sale-gate checks.
5. **Vet interplay** — vet calls, pregnancy checks, and birth assistance alongside routine work with ledger-derived cash.
6. **Complication costs** — treatment, withdrawal, and condition costs when a procedure goes wrong.
7. **Profit** — does a fixed-seed 365-day year reward skilled, timely procedures and punish skipped or botched work through condition and sale access, or are procedures cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a handled herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/routine-husbandry.ts#` (`ROUTINE_PROCEDURES`, `applyRoutineProcedure`) — skill gates, cash posting, seeded complications on the `husbandry.routine` stream, bounded records.
- The existing `manage_livestock` action table dispatch for these procedures, and fee postings deriving `finance.cashCents` from the freshly posted ledger.
- `src/farmbench/engine/livestock-health.ts#` (`recordTreatment`, `assessTreatmentPrecision`) and vet/pregnancy/birth-assist handlers.
- `src/farmbench/engine/workforce.ts#` (`WORKER_SPECIALTIES`, `attemptCertification`) as skill sources for gating.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do procedure dues, skill gaps, and complication outcomes surface with enabling tools before an unskilled attempt?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit scheduled health programmes, mustered weigh/drench sessions, breeding, or marketing except where a procedure directly changes them. The lens is whether routine husbandry is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/routine-procedures-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
