# Prompt: The farm-security farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a loss-prevention officer** whose edge is deterrence — installing lights, alarms, locks, and GPS trackers, running patrols to refresh the deterrence clock, and raising and investigating alarms so theft losses collapse. The purpose is to find out whether this narrower security tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/land-water.md` — **Farm security** and **Farm utilities**.
- `lat.md/machinery-labor.md` — **Acquisition and auctions**, **Machinery wear**, and **Inputs and upkeep**.
- `lat.md/scheduler.md` — **Standing night automations** and **Capital automation**.
- `lat.md/enterprise-economics.md` — **Upkeep, insurance, and lending**.
- `lat.md/finance.md` — **Ledger** and **Night settlement**; `lat.md/finance-night.md` — **Transfers and compliance**.
- `lat.md/scoring.md` — **NAV and outcomes** and **Optional NAV buckets and settlement posting**.
- `lat.md/events-markets.md` — **Events** and **Event magnitude and breadth**.
- `lat.md/tool-catalog.md` — **Crop and animal expansion**, **Observation and memory**, and **Info, compliance, and systems**; `lat.md/tool-plumbing.md` — **System tool groups**.
- `lat.md/validity-evidence.md#Coverage and methodology` — **Agent-readiness v4 remediation sweep**; `lat.md/lat.md` and `lat.md/provenance-integrity.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night theft and automation passes, and the public tool surface are supposed to work, and what a hardened farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this un-robbed farm and turning a profit. Use a documented fixed seed and the public tool surface. The agent buys controls at the sites that need them, patrols on schedule, answers every alarm with paid response work, and tracks deterrence against losses. It does not expand, trade, or run production enterprises beyond what must be protected — deterrence is the whole edge, and unlike infrastructure or power farmers it tests the theft-loss path rather than the failure path.

Record the seed, ruleset, opening scenario, and horizon for every artifact or authorized probe. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first and form current findings before consulting prior audits; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**; a source-only audit may establish a defect or impossibility, not runtime success.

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

1. **Orientation** — use `get_security_status`, `get_observation`, `get_automation_status`, and `get_power_status`; verify installed controls, open alarms, patrol recency, deterrence, power needs, coverage gaps, and next enabling tools are visible before a theft night.
2. **Installation** — trace `install_security_control` with `siteId`/`site_id` and `controlId`/`control_id` for `lighting`, `alarm`, `lock`, and `gps_tracker`; verify real site validation, cash cost, control caps, unique IDs, condition, persistence, and whether powered controls require available power at install or only at deterrence calculation.
3. **Patrols** — trace `run_security_patrol` with `siteId`; verify paid labour/cash posting, the seven-day clock, site scope versus farm-wide state, repeat calls, and observable decay.
4. **Alarms** — trace `raise_security_alarm` with `siteId` and `investigate_security_alarm` with `alarmId`/`alarm_id`; verify bounded records, seeded IDs, high-severity alerts, paid response, one-time resolution, and recovery when the alarm cap is reached.
5. **Deterrence math** — verify `theftDeterrenceFactor` combines serviced/powered security cameras, control condition and persistence, power availability, and patrol recency exactly once; test the floor and outage behavior.
6. **Losses** — trace theft event generation through `theftNight`; verify severity loss is scaled by deterrence, capped by available cash, posted once to the ledger, and observable without corrupting scheduled items or invariants.
7. **Profit and repeatability** — compare protected and unprotected fixed-seed seasons, complete repeated patrol/alarm cycles, and verify avoided losses exceed control/response costs before claiming economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on deterrence and theft settlement. Specifically verify:

- `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `src/farmbench/engine/farm-security.ts#installSecurityControl`, `src/farmbench/engine/farm-security.ts#runSecurityPatrol`, `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm`, `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm`, and `src/farmbench/engine/farm-security.ts#securityAlerts`.
- `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`, `src/farmbench/engine/power-system.ts#powerAvailable`, and `src/farmbench/engine/automation-assets.ts#installedSecurityCameras`; verify camera service/power state and control power requirements have live callers.
- `src/farmbench/engine/finance/transfers-night.ts#theftNight` and `src/farmbench/engine/finance-system.ts#createFinanceSystem`; verify event timing, loss scaling, cash cap, and Night ordering.
- `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`; verify all five public tools, operations domain, M/A/E versus `*` phases, aliases, exact status payload, and result codes.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, and `src/farmbench/engine/observe-alerts.ts`; verify coverage gaps, alarms, and recovery tools are projected.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`; verify capital, expense, loss, and NAV treatment.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and the automation/power invariants; verify outage and year-boundary persistence.

Across the loop, explicitly check caller-trusted economics, duplicate control/alarm/notice IDs, shadow registrations, record-cap recovery, rejected-install non-destructiveness, and persistence across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit production depth, insurance claims, or community relations beyond alarm effects except where a security decision directly changes them. The lens is whether theft deterrence is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/farm-security-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/events.ts#activeHazardCount`, `src/farmbench/engine/events.ts#compoundLossFactor`.
Changed files: `src/farmbench/engine/farm-security.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/farm-security.ts`.
Resolved since audit: F4 (High) resolved - `raiseSecurityAlarm` prunes investigated records above `MAX_SECURITY_ALARMS` and ids use `nextSequenceAfter('ALARM', ...)`, so the 12-alarm cap now frees.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) FS-1 - alarm investigation has no effect on deterrence or theft loss; (High) FS-2 - the security tech tree cannot pay back within 365 days at current theft magnitudes and control costs; (Medium) FS-4 (prior F1) - `theftNight` calls `theftDeterrenceFactor(next)` without `siteId`, so a patrol at site A still protects site B. Prior F3 is not reproduced - the uncovered theft remainder posts to accounts payable and is counted in NAV obligations.