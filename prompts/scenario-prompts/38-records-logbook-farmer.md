# Prompt: The records-and-logbook farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an evidence-first recordkeeper** whose edge is paperwork — filing operations-log entries for everything done, closing the gap on recordable work, and passing inspections, audits, and verification checks on evidence rather than flags. The purpose is to find out whether this narrower records tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/compliance-trade.md` — Records and logbooks, Compliance filings, Chain audit and verification, Certifications, Employment compliance and PPE.
- `lat.md/information-programs.md` — Programs, Information dating, Physical letters and light triage.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Obligations, tax, and bankruptcy, Night settlement, Transfers and compliance.
- `lat.md/scoring.md` — NAV and outcomes, Rankability and validity gates, Failure attribution.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — records, compliance, programs, mail, verification, and dispatcher contracts.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation and trust-boundary leads, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this fully documented farm and turning a profit. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent files a log entry for every recordable action, watches coverage gaps, meets filing deadlines, and keeps chain audits and spot checks clean. It does not optimise production or prices — evidence is the whole edge, and unlike certification or program specialists it tests the generic recordkeeping path that every other enterprise depends on.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's viability.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

1. **Orientation** — `get_records_status`, `get_observation`, and `get_upcoming_obligations`; verify coverage, retained entries, due work, filing deadlines, and enabling tools are readable before an audit samples them.
2. **Filing** — `file_log_entry` with actor, action, target, and note; verify validation, daily identity, bounded retention, duplicate handling, and whether an entry is treated as agent-filed evidence.
3. **Gap closure** — compare completed recordable work orders with filed entries; distinguish manual filing, `verify_field` backfill through `withAutoRecordedWorkOrders`, and any ordinary scheduler completion path. Do not assume `recordCompletedWorkOrder` or `executeCommand` has a live caller.
4. **Filings** — `file_report`, `get_nmp_status`, `get_mmp_status`, and `get_upcoming_obligations`; verify requirement discovery, current-clock filing, lateness penalties, annual revisions, MMP deadline sweeps, and once-only Night charges.
5. **Verification** — `verify_field`, `record_chain_audit`, `get_chain_audit`, and `get_records_status`; verify checks consume persisted work/log evidence, missing-record rework is priced, duties validate against the published registry, and clean-audit credit affects a real result.
6. **Mail and documents** — `manage_mail action=receive|list|open|flag|route`, `close_program_documents`, and program status tools; verify arrival/expiry, required-action matching, dispatched engine effects, document closure, and rejection recovery.
7. **Profit** — reconcile avoided penalties, audit credits, rework, filing fees, cash, liabilities, and NAV across a complete-record season and a deliberate-gap season; separate recordkeeping support from persona economics.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — schema/alias parity, phase access, idempotency, typed rejection, and batch rollback.
- `src/farmbench/tools/registry/records.ts#recordsToolEntries`, `src/farmbench/engine/operations-log.ts#fileOperationsLog`, `src/farmbench/engine/operations-log.ts#recordsDue`, and `src/farmbench/engine/operations-log.ts#operationsLogCoverage` — entry identity, retention, coverage arithmetic, and truthful due lists.
- `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, and `src/farmbench/engine/commands.ts#executeCommand` — search actual callers; prove which completion paths backfill records and which helpers are dead.
- `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`, `src/farmbench/engine/compliance-system.ts#evaluateComplianceFiling`, `src/farmbench/engine/compliance.ts#sweepComplianceFilings`, `src/farmbench/engine/compliance.ts#auditComplianceFilings`, and `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` — filing authority, deadline arithmetic, penalty caps, and duplicate-year behavior.
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `src/farmbench/engine/verification.ts#recordVerificationOutcome`, and `src/farmbench/engine/verification.ts#verificationFieldsFor` — evidence inputs, missing-record findings, rework pricing, retention, and audit-readiness truth.
- `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `src/farmbench/engine/chain-audit.ts#recordChainAudit`, `src/farmbench/engine/lifecycle-chains.ts#allDuties`, and `src/farmbench/engine/lifecycle-chains.ts#chainTimeCostMinutes` — chain/duty validation, evidence status, time costs, and live callers.
- `src/farmbench/tools/registry/letters.ts#lettersToolEntries`, `src/farmbench/engine/letters.ts#routeLetter`, `src/farmbench/tools/registry/programs.ts#programsToolEntries`, and `src/farmbench/engine/observe.ts#buildObservation` — mail routing to real engine effects, program closure, deadlines, alerts, and enabling tools.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/verification.ts#cleanAuditCreditCents`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState` — once-only money, audit-credit effect, unique IDs, bounded records, and persistence across ticks.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the production depth behind the logged actions, certification premiums, or market prices except where a record directly changes them. The lens is whether recordkeeping is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/records-logbook-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/engine/commands.ts#executeCommand`.
Changed files: `src/farmbench/engine/observe.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/letters.ts`.
Resolved since audit: M-38-3 is reclassified as intentional design, not a defect; do not re-report it as open.
Still open (Medium): M-38-1 - `allDueRecords` matches by action/targetId only, so one log entry can clear several work orders.
