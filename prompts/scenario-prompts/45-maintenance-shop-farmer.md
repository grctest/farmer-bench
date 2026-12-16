# Prompt: The maintenance-shop farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a preventive-maintenance manager** whose edge is uptime per dollar — ordering parts with lead times, scheduling service before breakdowns, and running priced repair jobs through a throughput-limited shop. The purpose is to find out whether this narrower shop tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/machinery-labor.md` — Shop, parts and preventive maintenance, Machinery wear, Fuel and logistics, Inputs and upkeep, Acquisition and auctions.
- `lat.md/scheduler.md` — Work orders, Capacity, Carry-over and resume.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Night settlement, Obligations, tax, and bankruptcy.
- `lat.md/scoring.md` — NAV and outcomes, Optional NAV buckets and settlement posting.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — shop, machinery, repair, scheduler, observation, and dispatcher contracts.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current remediation and trust-boundary leads, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this always-ready fleet and turning a profit. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent orders parts ahead of need, schedules service at intervals, opens repair jobs constrained by parts and bay hours, and keeps machines out of breakdowns during windows. It does not trade machines, hire crews, or market grain — shop discipline is the whole edge, and unlike equipment traders it tests maintenance rather than acquisition.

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

1. **Orientation** — `get_machinery_status`, `manage_shop action=due|status`, and `get_observation`; verify condition, engine hours, service countdown, parts ETAs/on-hand stock, bay hours, open jobs, grounded/out-of-service state, and recovery tools.
2. **Parts** — `manage_shop action=order partId=... quantity=...`; verify catalog part IDs, integer quantity, lead days, cost, line caps, arrival-year boundaries, on-hand gating, and duplicate order settlement.
3. **Scheduling** — `schedule_maintenance` in evening and `manage_shop action=due`; verify upcoming-Night execution, service cost preview, cash failure behavior, completion notices, and interaction with shop service jobs.
4. **Repair jobs** — `manage_shop action=open|complete` versus `repair_machine vendor=dealer|yard`; verify parts/bay/skill/cash gates, quote basis, downtime, out-of-service state, condition gain, completion idempotency, and work-order pause/resume recovery.
5. **Breakdown avoidance** — trace `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, and cold-start risk through `createMachinerySystem`; verify active-order caller, fuel/terrain/calibration uplifts, breakdown pauses, ready-tick return, and no hidden auto-resume.
6. **Value effects** — compare `fullConditionValueCents`, `withRecomputedResale`, `repairQuoteCents`, `dealerRepairQuoteCents`, and `machineSaleQuoteCents`; verify stable basis, condition applied once, shop-versus-dealer economics, and NAV cannot compound from repeated low-condition repairs.
7. **Profit** — reconcile parts, service, repair, fuel, labour, downtime, avoided breakdown loss, resale basis, cash, and NAV across preventive, reactive, and no-maintenance controls; report `standard` and `realism_v1` differences separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — schema/alias parity, evening maintenance access, dry-run behavior, idempotency, and rollback.
- `src/farmbench/tools/registry/shop.ts#shopToolEntries`, `src/farmbench/engine/shop.ts#orderParts`, and `src/farmbench/engine/shop.ts#onHandParts` — exact actions/arguments, part authority, integer quantities, lead-time arithmetic, stock caps, and arrival gating.
- `src/farmbench/engine/shop.ts#maintenanceDue`, `src/farmbench/engine/shop.ts#openRepairJob`, and `src/farmbench/engine/shop.ts#completeRepairJob` — due truth, bay/parts/cash gates, unique job IDs, quote/downtime authority, condition mutation, and early/duplicate completion rejection.
- `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/machinery.ts#readyTickAfterDays`, and `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` — parts/peak/express/vendor timing, tick conversion, service cost, and Night completion parity.
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, and `src/farmbench/engine/machinery-system.ts#createMachinerySystem` — `schedule_maintenance`, dealer/yard repair, live Night service caller, cash failure, and returned-to-service state.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#rollBreakdown`, and `src/farmbench/engine/machinery.ts#machineGrounded` — active-work caller, condition/hours inputs, seeded breakdowns, grounded gates, and paused-order recovery.
- `src/farmbench/engine/machinery.ts#fullConditionValueCents`, `src/farmbench/engine/machinery.ts#withRecomputedResale`, `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, and `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` — stable value basis, quote consistency, condition applied once, and no repair/NAV compounding.
- `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`, and `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` — fuel units, caller source/grade validation, delivered price, reserve floor, and ledger/inventory agreement.
- `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`, `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_NOTICE`, and `src/farmbench/engine/machinery.ts#machineryNeglectUpliftWithLedger` — `realism_v1`-only odometer/deferred-upkeep behavior, `standard` proxy/opt-in path, cold exposure, and ruleset parity.
- `src/farmbench/engine/shop.ts#shopAlerts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — actionable deadlines, unique machine/job/order IDs, balanced costs, NAV, and next-tick durability.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit machine trading, custom-work sales, crop work planning, or marketing except where a maintenance decision directly changes them. The lens is whether the shop is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/maintenance-shop-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/tools/registry/machinery.ts`.
Resolved since audit: service Night wiring fixed (`createMachinerySystem` calls the service path); `withRecomputedResale` has live callers; breakdown helpers (`applyMachineWear`, `breakdownHazard`, `rollBreakdown`) are live; shop registrations re-verified after the registry split; machine fire damage now routes through `applyMachineFireDamage` -> `withRecomputedResale`, and routine service is priced at `max(dealer quote, NAV gain)`.
Still open: MSH-16 (Critical) - repair is charged from a condition-scaled full basis without the hours/age haircut that prices the NAV it restores; MSH-14 (High) - completed shop jobs are never pruned, so the 12-job invariant eventually rejects every new job; MSH-13 (High) - the `manage_shop` provider schema drops `quantity`, `machineId` and `hours`; scheduled service still restores full condition, clears `outOfService` and leaves a stale `readyTick`; pivot-fire structure damage still bypasses `applyStructureConditionWrite`.
Matching audit re-read: `prompt_results/agent-readiness-v6/maintenance-shop-farmer/findings-and-fixes.md`.
