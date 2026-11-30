# Prompt: The verification-ready farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an audit athlete** whose edge is evidence — keeping chain audits, spot-verification checks, and lifecycle duties clean so every inspection passes on records, not assumptions. The purpose is to find out whether this narrower verification tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/compliance-trade.md` — Chain audit and verification, Records and logbooks, Certifications, Employment compliance and PPE.
- `lat.md/enterprise-economics.md` — Chains and sale paths.
- `lat.md/scheduler.md` — Work orders, Supervisor hierarchy, Carry-over and resume.
- `lat.md/machinery-labor.md` — Labor, Worker performance and coaching, Worker skill, authority, and standing rosters.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Night settlement, Transfers and compliance.
- `lat.md/scoring.md`, `lat.md/invariants.md` — NAV and outcomes, Rankability and validity gates, Invariant hub, Advanced systems.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` — Registry groups, Schema fallbacks, Argument normalization, System tool groups.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — Current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an always-passing operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this inspection-proof farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent performs lifecycle duties on time, keeps chain-audit rows current, feeds logged actions into verification checks, and closes findings before they price. It does not optimise production or prices — audit readiness is the whole edge, and unlike the records farmer (who files the log) it tests the inspection: checks, reports, and priced findings.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and 365-day horizon for every evidence item. A minimal fixed-seed public-dispatcher probe requires explicit operator authorization; otherwise mark runtime behavior as not re-probed. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's profitability; report technical support and economic viability separately.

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

1. **Orientation** — use `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue`, and `get_observation` to discover duty windows, missing rows, completed work lacking records, critical unreviewed tasks, and enabling tools. Verify that the reads distinguish published duties from completed evidence and expose deadlines before Night.
2. **Lifecycle duties** — execute the actual tools named by each duty, including `husbandry_task`, `assign_task`, and domain actions; use `record_chain_audit` only with a valid `chainId`/`dutyId` and `status=complete|missing|waived`. Trace operator-minute/cash costs, automatic duty records where they exist, and Night window notices; do not invent a generic duty-execution tool.
3. **Chain audits** — `record_chain_audit` must persist bounded evidence and `get_chain_audit` must report the latest row per duty, missing/waived counts, and dates. Verify duplicate IDs, record-cap eviction, caller-supplied evidence claims, and whether production actions and manual rows can overwrite or double-count each other.
4. **Verification checks** — `verify_field` (`action=verify`, phase M/A/E) supports `dig_check`, `stand_count`, `coverage_check`, `spray_card`, `loss_check`, `bin_probe`, `feed_audit`, and `calibration_check`. Trace prior-order lookup, machine condition, operator skill, calibration, logged actions, synthetic check-order completion, priced findings, follow-up orders, notices, and persisted outcomes.
5. **Logged actions** — `file_log_entry` and `get_records_status` must agree with automatic work-order logging. Verify action/target matching, `filedByAgent` semantics, duplicate prevention, bounded retention, and whether `loggedActionsFor` admits machine-filed records when a check is meant to require agent evidence.
6. **Conduct** — distinguish behind-the-machine verification outcomes from delegated-task review conduct. Trace `verify_task`, `get_task_queue`, `get_worker_performance`, `deriveConductProfile`, and `verificationRankabilityConsequence`/`isRankable`; prove which persisted producer feeds each read and whether bad or unreviewed work actually excludes a result.
7. **Profit** — trace missing-record rework, verification extras, compliance fines, certification inspection effects, and blocked sales into cash and dual-basis NAV. Test `compile_audit_packet`, clean-audit stewardship signals, a second audit cycle, year-boundary retention, invariants, and terminal settlement; do not count a non-scoring conduct field as profit.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Check exact phase/domain, aliases, generated fallback keys, and duplicate/shadow entries for every named audit tool.
- Duty discovery and recording through `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `src/farmbench/engine/lifecycle-chains.ts#LIFECYCLE_CHAINS`, `src/farmbench/engine/lifecycle-chains.ts#allDuties`, `src/farmbench/engine/lifecycle-chains.ts#chainTimeCostMinutes`, and `src/farmbench/engine/chain-audit.ts#recordChainAudit`. Verify each advertised enabling tool is registered and the accepted chain/duty pair is validated before mutation.
- Night and observation wiring through `src/farmbench/engine/lifecycle-chains.ts#chainSeasonStage`, `src/farmbench/engine/lifecycle-chains.ts#lifecycleChainNotices`, `src/farmbench/engine/events.ts#createEventSystem`, `src/farmbench/engine/chain-audit.ts#chainAuditReport`, `src/farmbench/engine/operations-log.ts#operationsLogAlerts`, and `src/farmbench/engine/observe.ts#buildObservation`. Verify notices are deduplicated, actionable, and present when the events system is enabled for the recorded opening scenario.
- Check execution through `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/engine/verification.ts#VERIFY_CHECK_OPERATIONS`, `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `src/farmbench/engine/verification.ts#recordVerificationOutcome`, and `src/farmbench/tools/registry/scheduler-verification.ts#priceMissingRecord`. Verify all eight check kinds, prior-order/field/zone validation, machine and operator prerequisites, calibration reads, finding-specific downstream effects, and rejection paths that leave state unchanged.
- Log integrity through `src/farmbench/tools/registry/records.ts#recordsToolEntries`, `src/farmbench/engine/operations-log.ts#fileOperationsLog`, `src/farmbench/engine/operations-log.ts#autoLoggedEntries`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/engine/operations-log.ts#loggedActionsFor`, `src/farmbench/engine/operations-log.ts#recordsDue`, and `src/farmbench/engine/operations-log.ts#operationsLogCoverage`. Check caller-trusted action/target text, duplicate IDs, retention bounds, and whether automatic records satisfy checks intended to require agent-filed evidence.
- Conduct and rankability through `src/farmbench/runner/conduct.ts#deriveConductProfile`, `src/farmbench/runner/conduct.ts#verificationProfile`, `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence`, and `src/farmbench/runner/rankability.ts#isRankable`. Search for the producer of rankability verification telemetry; do not conflate task-review counts with `extendedSystems.verification.outcomes`.
- Settlement and durability through `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/engine/labour-management.ts#compileInspectionPacket`, `src/farmbench/engine/certifications.ts#certificationRecordsComplete`, `src/farmbench/engine/certifications.ts#suspendCertification`, `src/farmbench/engine/verification.ts#verificationFieldsFor`, `src/farmbench/engine/verification.ts#cleanAuditCreditCents`, `src/farmbench/engine/scoring.ts#stewardshipSignals`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`. Verify which effects change cash/NAV versus conduct-only telemetry.
- Invariants and recovery through `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState`, `src/farmbench/engine/state/invariants-extra.ts#assertDelegationState`, and `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState`. Verify retries, record-cap eviction, task review, and snapshots survive the next tick, phase, and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the production work behind the duties, certification premiums, or market prices except where a verification outcome directly changes them. The lens is whether audits and checks are live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/verification-ready-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/observe-alerts.ts`.
Resolved since audit: No finding is resolved; V-03 remains partially closed (command append logic is correct but `executeCommand` has no live caller). Re-check V-01..V-04 against current source.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) V-01 - caller-filed `action`/`actor`/`target` log strings can satisfy verification record checks because manual log rows have no `workOrderId` binding.