# Prompt: The baler and hay equipment (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `baler_hay_equipment` machine ("Baler + hay equipment")**. This is not a hay enterprise, a forage-quality strategy, an alfalfa-persona, or a whole-farm season. The question is whether this **one baler package** is simulated end to end: its catalog identity, prices and 7-day lead, the 75 hp tractor and its `bale_straw` and `bale_forage` operations, the 1.5 m working width, the moisture gate that decides whether alfalfa cut at 20–30% can be brought to a safe 15–18% before baling, the spontaneous-combustion risk of wet bales, the contractor-baling alternative, its bale settings, wear, service, breakdown, repair, lay-up and cold start, the bales and stored feed it actually produces, its resale and auction value, and the recovery path when a bale job is too wet or is rejected. Everything about this baler that a benchmark farmer would need to reason about is in scope; a catalog width or a moisture notice with no live consumer is not a loop and must be reported as such.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — machine catalog, implement/tractor compatibility, work orders, hours, wear, service and operator capacity.
- `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md` — how equipment IDs, baling operations and roles load and validate.
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/livestock.md` — alfalfa and forage harvest moisture, field drying, hay quality and feed value.
- `lat.md/land-water.md`, `lat.md/weather.md` — field trafficability, rain and drying conditions for cut forage.
- `lat.md/finance.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — purchase, lease, maintenance, hired custom work and persisted bale/feed state.
- `lat.md/scheduler.md`, `lat.md/season-workflows.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — work orders, Night ticks, exposed tools and schemas.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete baler life cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of putting up saleable or feedable hay profitably with one baler package, verifying that every bale changes real forage, quality, risk and cash state. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. The agent reads the alfalfa stand and forecast, orders the baler with a 7-day lead, matches it to a 75 hp tractor, waits for cut forage to dry from 20–30% down to a safe 15–18%, avoids wet baling and spontaneous combustion, decides when a custom baling contractor is cheaper than owning the machine, manages wear and fuel, services and repairs the baler, lays it up in winter and eventually sells or auctions it at true condition. It does not run the whole crop farm, livestock or employee management except where baling directly depends on a tractor, a forage crop, weather, storage or a buyer.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the baler and hay equipment

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these baler-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The catalog ID is `baler_hay_equipment`, display name "Baler + hay equipment", a baler T1 implement with `bale_straw` and `bale_forage` in `EQUIPMENT_OPERATIONS`. Verify `parseEquipmentCatalog` loads exactly one entry with 3,500,000¢ new, 1,837,500¢ used, 78,750¢ lease and a 7-day lead, that a used purchase arrives at condition 58 with 2,000 hours, and that `buyMachine`/lease debit cash once and activate only after the lead time. Check both bale operations are distinct registry entries and neither is an alias that collapses straw and forage.

2. **Work enabled and compatibility.** A bale work order must bind the baler, a tractor of at least 75 hp, an operator and eligible cut forage or straw. Verify `checkMachineConfigure` enforces the horsepower floor with a specific rejection for an underpowered tractor, that `machineryToolEntries` exposes both `bale_straw` and `bale_forage` attachments and that attach/switch time (0.5 h) is charged. Check there is no second shadow registration for either operation and that the 1.5 m baler cannot work unattached or without a windrow.

3. **Best and worst field conditions.** Best baling is a dry, firm field with a uniformly dried windrow and no rain in the forecast; the worst is a wet or muddy field, a rained-on windrow or high humidity that keeps forage above the safe moisture band. Verify `machineGrounded`/`GROUNDED_CONDITION` and trafficability gates refuse a wet-field bale order, that `weatherWearMultiplier` mud ×2.5, frozen ×1.6 and forced ×1.5 apply when work is forced, and that the agent sees windrow moisture and forecast before committing so the 1.5 m pass is a real window decision.

4. **Settings, moisture and calibration.** Alfalfa hay is cut at 20–30% moisture and must reach a safe 15–18% before baling; verify the bale work order reads actual forage moisture rather than a caller label, that wet baling raises a spontaneous-combustion risk with a real Night consequence, and that bale density or size settings persist on the lot. Check whether `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` and `applyCalibrationConsequences` provide any live seam for this implement (published intervals are planter 365 d, sprayer 180 d, combine 365 d and tyres 365 d); if a bale-setting calibration is advertised but unwired, report the gap.

5. **Operation, capacity, buffers and refuel.** Derive a field capacity from the 1.5 m width and 75 hp draft and verify it governs acres or windrow length per day, operator-hours and tractor diesel burn. The baler is tractor-drawn with no onboard fuel regime, so verify `machineFuelBurnL`/`dieselQuoteCentsPerL` charge the tractor at 120¢/L plus 15¢/L delivery with bulk discounts of 2% at 500 L and 5% at 1,000 L and a 5 L reserve, and no phantom baler fuel. Check travel at 8 kph and attachment time are charged, that bale or storage buffers are respected, and that a wet windrow queues the job without consuming fuel for nothing.

6. **Wear, service and breakdown.** `applyMachineWear` must add min(5, hours × wearFactor × 0.1 × `weatherWearMultiplier`) per bale event, with cold-season wearFactor 2 against 0.5 in mild conditions; dusty forage and wet conditions make this seam material. Verify service is due at 100 engine-hours or 500 km via `machineHoursUntilService` and `runScheduledMaintenance` at 2% of value plus 12,000¢, that `breakdownHazard` is min(.25, .01 + .15 × ((100-condition)/100) × min(1, hours/10)) capped at 0.6, and that `machineWorkRateFactor` (1 at condition ≥70, 0.8–0.9 at 40–69, grounded below 40) reduces real bales made.

7. **Repair and parts.** Verify `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` give 2 or 4 days of downtime plus parts delay of 0 in stock, 5 at peak and 2 otherwise, express at 1.5× and yard repair at half cash only with skill ≥0.5 and 4 crew-hours. Check a rejected repair debits nothing, that a baler under repair cannot bale, and that the quote and condition change post once through the ledger.

8. **Winter lay-up and cold start.** Verify `applyMachineLayUp` charges 8,500¢ and persists an off-season state across the year boundary, that `coldStartFailureRisk` gives 0.25 failure when summer diesel is used in a freeze, and that `machineColdExposureLossPct` caps exposure loss at 8% per night and 6 nights per year. Check a failed cold start has an actionable recovery and that wet bales carried into winter storage still trigger their combustion and spoilage consequences rather than being frozen in time.

9. **Interaction with the forage enterprise it serves.** Prove the bale-to-feed loop exists rather than being a record-only step: trace a `bale_forage` or `bale_straw` work order through persisted bale lots into storage and then into feed value or sale, with the 15–18% safe band and the 20–30% harvest moisture governing quality. Verify wet bales actually create a spontaneous-combustion loss or quality dock at Night, that `storageCapacityAvailable` gates where bales go, and that the custom-hire contractor is a reachable alternative with its own cost rather than a decorative option. A bale counter with no quality, storage or feed consequence is a core-loop finding.

10. **Resale, auction and NAV.** Verify `resaleValueAtCondition` prices the baler from real condition and hours, and that `auctionRealisedGrossCents` applies 3% commission plus 15,000¢ transport, 4%/yr depreciation with a 0.4 floor, ±10% noise and a 7,500¢ relist on a failed sale. Check `scoreFarmRun` counts the implement and any receivable in NAV alongside bale inventory, a lease return removes it, and no sale posts twice across a tick or year boundary.

11. **Failure modes and recovery.** Enumerate underpowered tractor, wet or rained-on windrow, untrafficable field, missing operator, combustion-risk bales, grounded or broken baler, failed cold start, rejected repair, full storage and failed auction. Check each rejection code is specific and non-destructive, that `buildObservation` discloses the next enabling tool, that a retry rebinds tractor, windrow and operator without double-charging or double-baling, and that no rejected job creates bales, feed value or cash.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through purchase or lease, diesel, maintenance, repairs and lay-up against bale quality, spoilage or combustion losses, contractor fees and ending NAV. Repeat a second year to prove condition, bale quality and storage state persist, then drive the guard paths and confirm `assertStateInvariants`, `postLedgerEntry` and `runTick` hold. Report technical support and economic viability separately; one seed or a reference hay margin does not prove this baler profitable.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` — that `baler_hay_equipment` resolves once as a baler T1 implement with both `bale_straw` and `bale_forage`, 3,500,000¢/1,837,500¢/78,750¢, a 7-day lead, 75 hp and 1.5 m.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` — that acquisition, leasing and both bale operations are exposed, idempotent and cash-accurate.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `src/farmbench/engine/machinery.ts#machineWorkRateFactor`, `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION`, `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/machinery.ts#machineHoursUntilService` — that wear, conditions, power gating, work rate and service are live.
- `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/machinery-configure.ts#configureToolEntries` — that breakdown, repair and configuration are reachable.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`, `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` — scheduler hooks and any genuine bale-setting calibration seam.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`, `src/farmbench/engine/observe.ts#buildObservation` — the bale-to-storage loop, tractor fuel and the moisture/combustion disclosures.
- `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` — disposal truth for the implement.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — persistence and settlement of the baler, the bales and the cash.

## 5. Scope guardrails

Keep scope focused on the baler and hay equipment and the systems that make it work. Do not audit the whole crop farm, livestock feeding, other implements or labour management except where a baling action directly depends on them (a tractor, a forage crop, weather, storage, a contractor or a buyer). Hired labour and custom-hire baling are capacity inputs here, not management simulations. Do not treat the farmer's home life, family or succession as in scope. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/baler-hay-equipment/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` is the live moisture-derived baling settlement authority.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/forage.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional Night pass in every ruleset.
- The bale/forage loop is resolved/live: wood-hay and straw-bedding completion settle graded inventory through applyForageWorkOrderCompletion.
Remaining caveat: BALER-CAL-DEAD (baler calibration quality debit has no live consumer) remains High; no runtime probe was performed.
