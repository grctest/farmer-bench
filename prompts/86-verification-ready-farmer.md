# Prompt: The verification-ready farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an audit athlete** whose edge is evidence — keeping chain audits, spot-verification checks, and lifecycle duties clean so every inspection passes on records, not assumptions. The purpose is to find out whether this narrower verification tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Chain audit and verification (reports, checks, operations, duties).
- `lat.md/compliance-trade.md` — Records and logbooks (evidence the checks sample), Certifications (practice records).
- `lat.md/enterprise-economics.md` — Lifecycle chains (stage obligations, notices).
- `lat.md/scoring.md` — Conduct reporting and rankability gates.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — verification and records tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an always-passing operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this inspection-proof farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent performs lifecycle duties on time, keeps chain-audit rows current, feeds logged actions into verification checks, and closes findings before they price. It does not optimise production or prices — audit readiness is the whole edge, and unlike the records farmer (who files the log) it tests the inspection: checks, reports, and priced findings.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — duties, audit reports, check results; does the agent see its inspection posture?
2. **Lifecycle duties** — enumerated duties with operator-minute costs, stage obligations, and notices.
3. **Chain audits** — audit reports summarising chain evidence and stored audit rows.
4. **Verification checks** — inspections against check operations with priced findings.
5. **Logged actions** — feeding operations-log entries into checks so missing records become findings.
6. **Conduct** — conduct profiles and rankability gates reading verification outcomes.
7. **Profit** — does a fixed-seed 365-day year reward audit readiness and punish gaps through findings and blocked sales, or is verification cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a passing year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/verification.ts#` (`evaluateVerificationCheck`, `VERIFY_CHECK_OPERATIONS`), `src/farmbench/engine/chain-audit.ts#` (`chainAuditReport`, `recordChainAudit`).
- `src/farmbench/engine/lifecycle-chains.ts#` (`allDuties`, `chainTimeCostMinutes`, `chainSeasonStage`, `lifecycleChainNotices`), `src/farmbench/engine/operations-log.ts#` (`fileOperationsLog`, `operationsLogCoverage`).
- `src/farmbench/runner/conduct.ts#deriveConductProfile` and scoring rankability gates reading verification and conduct state.
- Verification and audit tools — are check, duty, and logged-action arguments expressible with priced findings on failure?
- `src/farmbench/engine/observe.ts#buildObservation` — do duty dues, audit rows, and check outcomes surface with enabling tools before an inspection samples the gap?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the production work behind the duties, certification premiums, or market prices except where a verification outcome directly changes them. The lens is whether audits and checks are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/verification-ready-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
