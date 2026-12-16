# Prompt: The bulk milk tank (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `bulk_tank` machine ("Bulk milk tank (2000 L)")**. This is not a dairy enterprise, a milk-marketing strategy, a cooling-service persona, or a whole-farm season. The question is whether this **one construct-capable specialist asset** is simulated end to end: its catalog identity, prices and 14-day lead, the way it is acquired or leased, the milk buffer it holds, the cooling physics that move it from a 3 °C target to a 4 °C safe maximum and a 9 °C full dump, the +3 °C/tick warming under 20 °C ambient, the cooler-failure event and `tankDumpNotice`, the fact that dumped milk is a saleable loss, its wear, service, breakdown, repair, lay-up and cold start, its effect on shipped milk quality and cash, its resale and auction value, and the recovery path when cooling fails. Everything about this tank that a benchmark farmer would need to reason about is in scope; a temperature constant or a dump notice with no live consumer is not a loop and must be reported as such.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — machine catalog, specialist domains, construct work orders, hours, wear, service and operator capacity.
- `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md` — how equipment IDs, operations and specialist roles load and validate.
- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md` — milking, milk quality, tank cooling and shipment.
- `lat.md/finance.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — purchase, lease, maintenance, lost milk and persisted asset state.
- `lat.md/scheduler.md`, `lat.md/season-workflows.md` — work-order binding, Night ticks, cooler events and the four-phase/365-day clock.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — exposed tools, schemas, fallbacks and work-order variants.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete bulk-tank life cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of shipping saleable milk profitably with one 2,000 L bulk tank, verifying that every cooling tick and every failure changes real milk, quality and cash state. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. The agent reads herd milk flow, acquires the tank within its 14-day lead, holds milk below the 4 °C safe maximum while targeting 3 °C, watches it warm +3 °C per tick toward a 9 °C dump, responds to a cooler-failure event and `tankDumpNotice` before milk is lost, arranges pickup within the 2,000 L buffer, services and repairs the tank, lays it up in winter and eventually sells or auctions it at true condition. It does not run the whole dairy, feed formulation or milk marketing except where cooling directly depends on cows, a tank, power or a buyer.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the bulk milk tank

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these bulk-tank-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The catalog ID is `bulk_tank`, display name "Bulk milk tank (2000 L)", a specialist T1 `construct` asset. Verify `parseEquipmentCatalog` loads exactly one entry with 2,200,000¢ new, 1,100,000¢ used, 50,000¢ lease and a 14-day lead, that a used purchase arrives at condition 58 with 2,000 hours, and that `buyMachine`/lease debit cash once and activate the tank only after the lead time. Check that specialist-domain gating admits a qualified agent and that a lease never becomes a free permanent asset or a duplicate catalog entry.

2. **Work enabled and compatibility.** Construct and milk-storage operations must be reachable: one registry entry, correct domain and phase, an exported schema admitting all handler actions and aliases, and a dispatcher-normalized handler. Verify `checkMachineConfigure` binds the tank to a herd and a milking source, that 2,000 L caps what can be held, and that an over-capacity delivery queues or rejects with an actionable path rather than silently creating milk. A capacity number that exists only in the catalog is a finding.

3. **Best and worst conditions.** Best cooling conditions are a shaded, ventilated location at 20 °C ambient with the lid sealed, a clean tank and power for the compressor; the worst are hot ambient above 20 °C, an open lid, direct sun and a failing compressor. Verify the +3 °C/tick warming model is driven by real tick and ambient state, that `weatherWearMultiplier` mud ×2.5, frozen ×1.6 and forced ×1.5 apply where a forced install or service is pushed through bad conditions, and that `buildObservation` shows temperature and headroom before the agent commits to a pickup interval.

4. **Settings, temperature targets and calibration.** The target is 3 °C, the safe maximum is 4 °C and a full dump occurs at 9 °C; verify `dairyTankTick` moves temperature toward those thresholds on every tick and that crossing 4 °C affects quality while reaching 9 °C actually dumps inventory. Check whether `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` and `applyCalibrationConsequences` provide any live calibration seam for the thermostat (published intervals are planter 365 d, sprayer 180 d, combine 365 d and tyres 365 d); if a thermostat setting is advertised but unwired, report the gap. Verify an agent cannot set temperature by caller label alone.

5. **Operation, capacity, buffers and energy.** The 2,000 L buffer must fill from real milk, block deliveries when full and empty only through a pickup or a dump; verify `storageCapacityAvailable` and `dairyTankTick` share the same persisted volume. Check the cooler-failure event triggers a real state change and `tankDumpNotice`, that a dumped volume is removed from saleable inventory and recorded as a loss rather than converted into cash, and that pickup timing is an economic decision the agent can make from observed temperature and volume. Charge any power or service cost through the ledger rather than leaving it implicit.

6. **Wear, service and breakdown.** `applyMachineWear` must add min(5, hours × wearFactor × 0.1 × `weatherWearMultiplier`) per operating cycle, with cold-season wearFactor 4 against 0.5 in mild conditions. Verify service is due at 100 engine-hours or 500 km via `machineHoursUntilService` and `runScheduledMaintenance` at the condition-gain repair quote (floored at the restored NAV), that `breakdownHazard` is min(.25, .01 + .15 × ((100-condition)/100) × min(1, hours/10)) capped at 0.6, and that a degrading tank actually cools less well through `machineWorkRateFactor` (1 at condition ≥70, 0.8–0.9 at 40–69, grounded below 40 via `machineGrounded`/`GROUNDED_CONDITION`). A condition number that never reaches cooling math is a finding.

7. **Repair and parts.** Verify `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` produce 2 or 4 days of downtime plus parts delay of 0 in stock, 5 at peak and 2 otherwise, express at 1.5× and yard repair at half cash only with skill ≥0.5 and 4 crew-hours. Check a rejected repair debits nothing, that a tank under repair cannot accept or cool milk, and that the quote and condition change post once through the ledger.

8. **Winter lay-up and cold start.** Verify `applyMachineLayUp` charges 8,500¢ and persists an off-season state across the year boundary, that `coldStartFailureRisk` gives 0.25 failure when summer diesel or coolant is used in a freeze, and that `machineColdExposureLossPct` caps exposure loss at 8% per night and 6 nights per year. Check that a failed restart has an actionable recovery rather than a notice, and that winter ambient does not freeze milk into a silent saleable asset when the cooler is off.

9. **Interaction with the dairy enterprise it serves.** Prove the milk loop exists rather than being a record-only step: trace milk from `dailyMilkKg` per cow into the 2,000 L buffer through `dairyTankTick`, then into a pickup, a quality grade and cash. Verify a cooler-failure event warms the tank at +3 °C/tick, that a `tankDumpNotice` leads to an actual dumped volume and a saleable loss, and that a full tank blocks further milking instead of minting phantom milk. If milk disappears only as a log line without an inventory and ledger change, report a core-loop defect.

10. **Resale, auction and NAV.** Verify `resaleValueAtCondition` prices the tank from real condition and hours, and that `auctionRealisedGrossCents` applies 3% commission plus 15,000¢ transport, 4%/yr depreciation with a 0.4 floor, ±10% noise and a 7,500¢ relist on a failed sale. Check `scoreFarmRun` counts the asset and any receivable in NAV, a lease return removes the asset and liability, and no sale posts twice across a tick or year boundary.

11. **Failure modes and recovery.** Enumerate full tank, cooler failure, milk above 4 °C, a 9 °C dump, missed pickup, grounded or broken cooler, failed cold start, rejected repair and failed auction. Check each rejection code is specific and non-destructive, that `buildObservation` discloses the next enabling tool, that a retry rebinds tank and pickup without double-posting milk or cash, and that no failed cooling leaves milk saleable at full price.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through purchase or lease, maintenance, repairs, lay-up and dumped milk against shipped milk receipts and ending NAV. Repeat a second year to prove temperature, condition and service history persist, then drive the guard paths and confirm `assertStateInvariants`, `postLedgerEntry` and `runTick` hold. Report technical support and economic viability separately; one seed or a generic dairy margin does not prove this tank profitable.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` — that `bulk_tank` resolves once as a specialist T1 `construct` asset with 2,200,000¢/1,100,000¢/50,000¢ and a 14-day lead.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` — that acquisition, leasing and activation are exposed, idempotent and cash-accurate.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `src/farmbench/engine/machinery.ts#machineWorkRateFactor`, `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION`, `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `src/farmbench/engine/machinery.ts#checkMachineConfigure` — that wear, conditions, cooling degradation and service are live.
- `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` — that breakdown and repair charge and disable real cooling.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`, `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` — scheduler hooks and any genuine thermostat calibration seam.
- `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `src/farmbench/engine/observe.ts#buildObservation` — the milk-to-tank-to-dump loop and its disclosures.
- `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`, `src/farmbench/tools/registry/machinery.ts#configureToolEntries` — disposal truth and configuration surface.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — persistence and settlement of the tank, its milk, its temperature and its cash.

## 5. Scope guardrails

Keep scope focused on the bulk milk tank and the systems that make it work. Do not audit the whole dairy, the parlor as a separate asset, feed formulation, milk marketing channels or other machines except where a tank action directly depends on them (cows, milk flow, power, a pickup buyer). Hired labour and contractors are capacity inputs here, not management simulations. Do not treat the farmer's home life, family or succession as in scope. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/bulk-milk-tank/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` are newly exported cold-start/cold-wear authorities; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is now a provider-visible tool with explicit non-destructive lay-up codes. `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` and `src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick` are exported dairy-cooling authorities.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/dairy-operations.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional Night pass in every ruleset.
- The thermostat seam is resolved: CALIBRATION_KINDS includes thermostat and bulkTankCoolerCapacityCPerTick lapses apply a 0.6 capacity factor.
Remaining caveat: TANK-HEADROOM-OBS (fill/headroom absent from the primary observation) remains Medium; no runtime probe was performed.
