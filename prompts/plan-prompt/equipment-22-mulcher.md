# Prompt: The mulcher (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow machine: the `mulcher` ("Mulcher")**. This is not a no-till strategy, a cover-crop enterprise, a whole-farm season, or a machinery-dealer audit. The question is whether this **one implement** is simulated end to end: its catalog identity, its T1 / 75 hp / 4.6 m / `mulch` + `terminate_cover` classification and its three price figures; the zero-day lead and the buy-or-lease path that puts it on the yard; the tractor and operator that can run 8 ac/h; the ground and weather where mulching returns biomass and the ground where it smears, scalps or spreads residue badly; the attach, travel, capacity and refuel math; wear, service, breakdown and repair; winter lay-up and cold starting; the nitrogen, residue and intercropping consequences of terminating a cover; and the resale, auction and NAV outcome when the agent keeps or sells it. Everything a benchmark farmer would need to reason about this mulcher is in scope; everything that is not the mulcher is out of scope except where mulching directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — machinery classes, operations, work-order binding, operator skill, crew hours and contractor fallback.
- `lat.md/scheduler.md` — work orders, queues, activation paths and the Night tick that executes queued work.
- `lat.md/crops.md`, `lat.md/crop-operations.md` — cover-crop termination, biomass N, residue return, mulch bonus and field history.
- `lat.md/nutrient-herd-detail.md` — legume N credits, uptake shapes, immobilisation and retention after incorporation.
- `lat.md/land-water.md` — soil texture, field capacity, trafficability, compaction and residue cover.
- `lat.md/weather.md` — rainfall, mud, frost, temperature and the daily wear multiplier.
- `lat.md/finance.md`, `lat.md/events-markets.md` — cash, credit, receivables, NAV, depreciation and auctions.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — exposed tool surface, schemas, fallbacks and work-order variants.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete operating life for this mulcher is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with a goal that includes owning or hiring this mulcher profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this machine works. The agent reads the yard and its cash position, buys or leases the mulcher, checks which tractor and operator can run its 4.6 m header at 8 ac/h, watches field trafficability and residue condition, times termination against the cover's biomass and N credit, accounts for diesel and engine hours, services at 100 hours or 500 km, repairs breakdowns, lays the machine up for winter, and decides whether to keep, relist or auction it. It does not run livestock, bees, an orchard, a greenhouse or a processing line except where mulching itself needs a tractor, an operator, fuel, a field or a buyer.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a termination window falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the mulcher

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these mulcher-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and discovery.** The catalog ID is `mulcher`, display name `Mulcher`: class `mulcher` T1, 75 hp, 4.6 m, 8 ac/h, operations `mulch` and `terminate_cover`, cash price 1200000¢, secondary value 630000¢, lease/hire figure 27000¢, zero-day lead. Verify `parseEquipmentCatalog` loads exactly one entry with those literals, `EQUIPMENT_OPERATIONS` exposes both operations, and `machineryToolEntries` publishes them through provider-visible tools. Check neither operation is a shadow alias of `mow_forage`, that `terminate_cover` is not silently unavailable outside one phase, and that the three price figures are live inputs rather than catalog decoration.

2. **Acquisition: cash, lease and used condition.** Verify `buyMachine` debits 1200000¢ exactly once and places a unique mulcher in the yard, while `leaseMachineCostCents` charges the 27000¢ hire figure through the ledger with a zero-day lead instead of granting free capacity. Probe the used path: shared used condition 58 and 2000 h must lower price, lower `machineWorkRateFactor` and raise `breakdownHazard`, not merely relabel a new machine. Confirm `postLedgerEntry` and `assertStateInvariants` balance cash, asset and any lease liability in one transaction.

3. **Work enabled and compatibility.** Both `mulch` and `terminate_cover` must be real work orders. Verify `checkMachineConfigure` admits a 75 hp-class tractor with a 4.6 m mulcher, rejects an unmatched power unit, and that 0.5 h attach plus 8 kph travel accrue against the order. Check operator qualification and crew-hours bind or queue with an actionable path, that the 8 ac/h capacity is derived from width and `machineWorkRateFactor`, and that a mulcher already committed, leased out, grounded or laid up cannot be double-booked.

4. **Best and worst field conditions.** Best ground is a dry-enough, trafficable cover stand with biomass worth returning; worst is mud, frost, a compacted or stony seedbed and a cover too immature to yield N. Verify `weatherWearMultiplier` applies ×2.5 mud, ×1.6 frozen and ×1.5 forced, and cold-season wearFactor 4 against 0.5 in season. Confirm `machineGrounded` and `machineWorkRateFactor` (1 at condition ≥70, 0.8–0.9 at 40–69, grounded below 40) are read from persisted condition, and `isTrafficable`/`soilTrafficabilityReason` reach `buildObservation` before the agent commits.

5. **Settings, calibration: best and worst.** A mulcher is not a planter, sprayer or combine, so verify `CALIBRATION_KINDS` and `CALIBRATION_INTERVAL_DAYS` (planter 365, sprayer 180, combine 365, tyres 365 days) do not manufacture a fake overdue calibration, while cutting height, residue spread and tyre settings are checked where exposed. Resource-scope note: `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` maps the mulcher to `['mulcher']`, so this machine has a real mulcher calibration (365-day interval) rather than inherited generic debt. Check `applyCalibrationConsequences` moves real state only for a genuine configured tolerance breach, and that a bad setting is disclosed up front rather than appearing later as unexplained biomass loss.

6. **Operation, capacity, buffers and refuel.** There is no seed or grain buffer, so diesel is the consumable: verify 120¢/L plus 15¢ delivery, bulk 2% at 500 L and 5% at 1000 L, and the 5 L reserve are enforced by `machineFuelBurnL` before work starts. Check `machineHoursUntilService`, condition and weather drive the 8 ac/h rate and engine-hour accrual, that partial fields stop at a stored boundary, and that an empty tank queues refuel instead of silently completing termination.

7. **Wear, service and breakdown.** Verify `applyMachineWear` computes `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` per period and persists hours and condition. Service falls due at 100 engine-hours or 500 km and `machineHoursUntilService` must count down truthfully. Confirm `runScheduledMaintenance` debits the condition-gain repair quote (floored at the NAV it records), and `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` capped at 0.6 fires on a live tick with a disclosed alert.

8. **Repair and parts.** Verify `repairQuoteCents` prices parts at 0/5 peak-season/2 baseline, `repairDowntimeDays` at 2 or 4 days, express repair at 1.5× and yard repair at half cash with skill ≥0.5 and 4 crew-hours. Check `repairToolEntries` exposes an exact schema covering all three paths, that a rejected quote consumes neither days nor parts, and that restored condition and hours match the quote after the machine returns to service.

9. **Winter lay-up and cold start.** Verify `applyMachineLayUp` charges 8500¢ and changes stored state so the mulcher cannot be hitched without an activation path. Check `machineColdExposureLossPct` caps exposure at 8% per night, decaying with each additional exposure night and `coldStartFailureRisk` applies the 0.25 summer-diesel-in-freeze penalty. Confirm an un-lay-up and a cold-start retry are real non-destructive transitions rather than notices.

10. **Interaction with the crop and enterprise served.** Mulching earns its keep by terminating cover crops for biomass N and residue return. Verify `terminateIntercrop` and `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion` actually move cover state, biomass N credit, residue cover and mulch-bonus fields for the target crop, and that `buildObservation` reports the before/after N and residue the agent paid for. Check a termination on the wrong field, before biomass accrual or after the planting window, is consequential or explicitly refused, and that the effect persists through `runTick`.

11. **Resale, auction and NAV.** Verify `resaleValueAtCondition` prices from persisted condition and hours and `auctionRealisedGrossCents` applies 3% plus 15000¢ transport, 4%/year depreciation with a 0.4 floor, ±10% noise and 7500¢ relist. Naming/scope note: these are separate narrow resale, repair (`repairQuoteCents`) and auction helpers, not a combined resale/repair/auction wrapper, so verify each helper's live caller independently. Check private sale, auction and relist all consume the same condition truth, cash and inventory post once through `postLedgerEntry`, and `scoreFarmRun` counts either the asset or proceeds in NAV, never both.

12. **Failure modes and recovery.** Force each guard: non-trafficable ground, missing tractor, unqualified operator, dry tank, grounded condition, overdue service, cold start in freeze, an immature cover, a rejected quote or sale. Verify each rejection is specific and non-destructive with a disclosed next enabling tool; check no path mints cash, duplicates the machine, half-applies a termination or strands a queued order. `assertStateInvariants` must hold through every failure and retry.

13. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day run through purchase or lease, diesel, attach/travel, service, breakdowns, parts, lay-up and resale, and credit the cover's biomass N and residue return where the model books them. Repeat a second season to prove condition, hours, service and intercrop memory persist, then prove guard paths fail safely. Do not infer mulcher profitability from the scripted reference or one seed; report technical support and economic viability separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` — the single `mulcher` entry, its two operations and its literals reach the exposed tool surface.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`, `src/farmbench/engine/machinery.ts#checkMachineConfigure` — cash, lease and configuration gates consume catalog truth.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#machineWorkRateFactor`, `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `src/farmbench/engine/machinery.ts#machineHoursUntilService` — wear, rate, hazard, grounding and fuel math are live callers.
- `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` — repair economics and downtime reachable through an exact schema.
- `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` — resale and auction consume persisted condition, hours and fees.
- `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`, `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` — lay-up, cold start, service and calibration consequences run on real ticks.
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS`, `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` — termination and mulching move real cover, residue and nitrogen state.
- `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — schemas, observation, tick, settlement, scoring and invariants close the loop.

## 5. Scope guardrails

Keep scope focused on the mulcher and the systems that make it work. Do not audit forage mowers, tillage tools, planters, livestock, bees, orchard, greenhouse, processing, employee management or other machines except where mulching directly depends on them (a compatible tractor, an operator, a work order, fuel, a cover crop, a field). Hired labour and contractors are capacity inputs here, not management simulations. Do not treat the farmer's home life, family or succession as in scope. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/mulcher/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` are newly exported cold-start/cold-wear authorities; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is now a provider-visible tool with explicit non-destructive lay-up codes.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/crop-completion.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally on every phase in every ruleset.
- MULCHER-CALIBRATION-KIND, TERMINATE-COVER-LOOP and MULCH-BONUS are resolved: the mulcher calibration kind is registered and mulch-before-till earns a +2.5% establishment leg.
Remaining caveat: MULCHER-M-01 (residue-incorporation calibration debit has no settlement consumer) remains Medium; no runtime probe was performed.
