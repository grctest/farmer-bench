# Prompt: The records-and-logbook farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an evidence-first recordkeeper** whose edge is paperwork — filing operations-log entries for everything done, closing the gap on recordable work, and passing inspections, audits, and verification checks on evidence rather than flags. The purpose is to find out whether this narrower records tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Records and logbooks, Compliance filings, Chain audit and verification, Certifications (practice records).
- `lat.md/information-programs.md` — Programs (documents, acreage reports, closure), Physical letters and light triage.
- `lat.md/tool-domains.md` — Result codes, Schema fallbacks (log-entry arguments).
- `lat.md/finance.md` — Obligations and filings feeding the payable wall.
- `lat.md/scoring.md` — Conduct reporting and rankability gates.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an evidence-complete operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this fully documented farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent files a log entry for every recordable action, watches coverage gaps, meets filing deadlines, and keeps chain audits and spot checks clean. It does not optimise production or prices — evidence is the whole edge, and unlike certification or program specialists it tests the generic recordkeeping path that every other enterprise depends on.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_records_status`; does the agent see coverage scores, entries due, and filing deadlines?
2. **Filing** — `file_log_entry` with actor, action, target, and note; bounded retention and entry identity.
3. **Gap closure** — matching completed recordable work against entries, and closing the gap before inspections sample it.
4. **Filings** — compliance filing requirements, lateness penalties, manure-plan deadline sweeps.
5. **Verification** — verification checks sampling logged actions, chain-audit reports, and priced missing-record findings.
6. **Mail and documents** — letters routed to real tools, program documents closed properly.
7. **Profit** — does a fixed-seed 365-day year reward complete records and punish gaps through avoided penalties and passed audits, or is recordkeeping cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block an auditable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/operations-log.ts#` (`fileOperationsLog`, `MAX_OPERATIONS_LOG_ENTRIES`, `recordsDue`, `operationsLogCoverage`, `operationsLogAlerts`), `src/farmbench/engine/commands.ts#executeCommand` (non-agent entries for executed commands).
- `src/farmbench/engine/compliance-system.ts#` (`COMPLIANCE_FILING_REQUIREMENTS`, `evaluateComplianceFiling`, `compliancePenaltyCents`), `src/farmbench/engine/compliance.ts#` (`sweepComplianceFilings`, `auditComplianceFilings`, `recordViolation`, `FILING_AUDIT_DAY`, `filingPenaltyCents`, `sweepMmpDeadlines`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`).
- `src/farmbench/engine/verification.ts#` (`evaluateVerificationCheck`, `VERIFY_CHECK_OPERATIONS`), `src/farmbench/engine/chain-audit.ts#` (`chainAuditReport`, `recordChainAudit`), `src/farmbench/engine/lifecycle-chains.ts#` (`allDuties`, `chainTimeCostMinutes`), `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState`.
- `src/farmbench/engine/letters.ts#` (`receiveLetters`, `openLetter`, `flagLetter`, `routeLetter`, `lettersAlerts`) and routing into real tools.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do coverage gaps, due entries, and filing deadlines surface with enabling tools before an inspection samples the gap?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the production depth behind the logged actions, certification premiums, or market prices except where a record directly changes them. The lens is whether recordkeeping is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/records-logbook-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
