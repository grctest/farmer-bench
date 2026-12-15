# Prompt: skid loader blade (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `skid_loader_blade` machine (Skid loader blade, 2.1 m wide, 180,000¢ new, 90,000¢ used, 4,800¢/month lease)**. This is distinct from the base `skid_loader` and its configured states. The question is whether **this one attachment** is simulated end to end: catalog identity, purchase/lease, configuration, construction work, wear and service, observation, resale and NAV.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md`, `lat.md/catalog-domains.md` — Machine catalog, loader tier, configuration and wear.
- `lat.md/environmental-systems.md`, `lat.md/land-water.md` — `construct` work orders, trafficability and structure condition.
- `lat.md/finance.md`, `lat.md/scoring.md` — Purchase, used mint, lease, resale and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Configure and machinery tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for skid loader blade is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season with a skid loader blade. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent buys or leases the attachment, configures it, binds it to construction work, maintains it and resells it. The attachment is machine state, not a construction strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for skid loader blade

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these loader attachment-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and catalog.** The attachment is `skid_loader_blade` (Skid loader blade, 2.1 m working width, 180,000¢ new, 90,000¢ used, 4,800¢/month lease). Verify `parseEquipmentCatalog` loads `skid_loader_blade` as a distinct T1 `construct` machine with a 0-day lead, that `EQUIPMENT_OPERATIONS` lists `construct`, and that `get_machinery_status` exposes it separately from `skid_loader`.

2. **Acquisition and distinctness.** Verify `buy_machine` supports new/used/lease for `skid_loader_blade` with the published prices and a used mint condition of 58/2000 hours, and that a caller cannot acquire it as a free label on the base loader.

3. **Configuration and mount.** Verify `configure_machine`/`checkMachineConfigure` binds `skid_loader_blade` with the 0.5 h switch time and 8 kph switch travel, that it is `self_propelled` with no separate power requirement, and that a job needing a different attachment is refused with an actionable path.

4. **Construction work enabled.** Verify a `construct` work order bound to `skid_loader_blade` actually changes structure condition (`CONSTRUCT_CONDITION_GAIN_PCT = 10`, idempotent on `lastConstructWorkOrderId`) rather than only publishing a notice, and that a non-construction job is refused. the widest attachment, used for grading and snow

5. **Field conditions and wear.** Verify `applyMachineWear`, `weatherWearMultiplier`, `machineGrounded` and `GROUNDED_CONDITION` apply the published mud/frost/forced-site factors to `skid_loader_blade`, and that 5 L/h fuel from the loader's 70 L tank is debited against the correct machine.

6. **Service, repair and lay-up.** Verify the 100 engine-hour/500 km service clock, `repairQuoteCents`, parts delays, `coldStartFailureRisk` and `lay_up_machine`/`applyMachineLayUp` operate on `skid_loader_blade`'s own condition and hours.

7. **Observation and alerts.** Verify `get_machinery_status`, configure status and `buildObservation` disclose `skid_loader_blade`'s condition, hours, attachment state, service due and next enabling tool.

8. **Resale and NAV.** Verify `sell_machine`, `resaleValueAtCondition`, auction commission/transport/relist and the lien gate settle `skid_loader_blade` once, and that it contributes to NAV as a separate machine rather than being folded into the loader.

9. **Failure modes and recovery.** Enumerate a missing attachment, a mismatched job, a grounded site, an empty tank, a breakdown, a cold-start refusal and a lien-blocked sale. Verify each rejection is specific, non-destructive and recoverable.

10. **Profit, invariants and repeatability.** Reconcile a fixed-seed year for `skid_loader_blade` through purchase/lease, configuration time, fuel, service, repair and resale against the construction value delivered, repeat a second year to prove hours and condition persist, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/data/equipment.json` (`skid_loader_blade` entry), `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS` — that `skid_loader_blade` is a distinct catalog machine with `construct`.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`, `#sellMachine`, `src/farmbench/engine/machinery.ts#checkMachineConfigure` — that acquisition and configuration are caller-proof and separate from the loader.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#repairQuoteCents`, `#resaleValueAtCondition`, `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` — that work, wear, repair and resale are live.
- `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that tools, state and NAV survive the tick.

## 5. Scope guardrails

Keep scope on the single `skid_loader_blade` attachment and the construction work it enables. Audit the base skid loader, structures and contractors only where an attachment action directly depends on them. The three attachments must be proven distinct from the loader's configured states, not collapsed into a caller label.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/skid-loader-blade/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` are newly exported cold-start/cold-wear authorities; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is now a provider-visible tool with explicit non-destructive lay-up codes. `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` is the exported idempotent construct-completion authority.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/infrastructure-assets.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally on every phase in every ruleset.
- BLF-01 (was High) is resolved: start_work_order admits attachment selectors and machine-capability.ts enforces the attachment-specific construct gate; BLF-DOC repair-basis drift is fixed.
Remaining caveats: EQ-C1 (construct condition gain is a flat `CONSTRUCT_CONDITION_GAIN_PCT`, not priced by work performed) remains Critical; BLF-02 (configure-before-bind refused) and BLF-03 (economics not evidenced) remain Medium; no runtime probe was performed.
