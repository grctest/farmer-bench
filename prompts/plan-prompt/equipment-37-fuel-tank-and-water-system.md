# Prompt: The fuel-tank-and-water-system manager (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `fuel_tank` / `water_system` fixed utilities ("Fuel tank / well water system")**. This is not a whole-farm season, a fuel-trading persona, an irrigation strategy, or a generic utility policy. The question is whether these **two utilities** are simulated end to end: their identity, capacity, condition and resale, the 2000 L yard diesel tank and the single farmstead water system, the 120¢/L diesel quote with a 15¢/L delivery charge, the 2%@500 L and 5%@1000 L bulk tiers, the +20¢/L elevator premium, next-morning delivery scheduling, the 5 L reserve, how fuel burn drains the tank and how stock water freezes via `waterFreezeFraction`, what heated troughs and rotation refusal do, what storms and floods do to the assets, what repair restores, resale and NAV, and whether a second year of fueling and watering is repeatable and profitable. Everything about these utilities that a benchmark farmer would need to reason about is in scope; everything that is not them is out of scope except where machines or livestock directly depend on them.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/finance.md`, `lat.md/events-markets.md` — diesel quotes, delivery fees, bulk tiers, elevator premium, ledger and fuel budgeting.
- `lat.md/machinery-labor.md` — machine fuel burn, tank capacity, refuelling work orders and the 5 L reserve.
- `lat.md/land-water.md`, `lat.md/livestock.md` — farmstead water supply, stock water, freezing, heated troughs and rotation refusal.
- `lat.md/weather.md` — temperature, freeze, storm and flood events that freeze water or damage utilities.
- `lat.md/land-water.md#Farm utilities` — fixed utility assets, condition, storm damage, flood exposure and failure.
- `lat.md/scheduler.md` — next-morning fuel delivery and water-maintenance work-order binding.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — exposed fuel/water tools, schemas, fallbacks and work-order variants.
- `lat.md/marketing-channels.md` — how grain hauling fuel cost reaches delivered sale value.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete year of fuelling machines and watering livestock from these utilities is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of keeping machines fuelled and livestock watered profitably from one diesel tank and one water system. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves these entities work. The agent starts with a 2000 L `fuel_tank` at condition 80 worth 300000¢ resale and one `water_system` at condition 70 worth 500000¢, buys diesel at 120¢/L plus 15¢/L delivery, earns 2% at 500 L and 5% at 1000 L, avoids the +20¢/L elevator premium, schedules delivery for the next morning, never burns the 5 L reserve, watches waterFreezeFraction in winter and uses heated troughs or rotation to avoid refusal. It does not run a grain elevator, a greenhouse or a processing line except where fuel or water directly feeds a machine or an animal.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a next-morning fuel delivery or a winter freeze window falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the fuel tank and water system

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes utility profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these utility-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** `fuel_tank` is 2000 L at condition 80 with 300000¢ resale; `water_system` is one farmstead unit at condition 70 with 500000¢ resale. Verify `STRUCTURES` and `StructureState` resolve both as distinct persisted assets with capacities, conditions and resale figures, that acquisition or build debits cash and owner hours once, and that the two are not aliases for a single generic utility. Check a second acquisition cannot mint an unpriced or duplicate asset and that the yard tank and the farmstead water system appear in `availableToolsForState` under the right prerequisites.

2. **Capability and compatibility.** The tank stores diesel; the water system supplies stock water. Verify `machineFuelBurnL` draws only from the persisted tank and that a machine cannot refuel from a caller-supplied free quantity, that `waterSystemStatus` reports the real farmstead supply and freeze state, and that the tank only accepts diesel. Check that a fuel delivery must go into the tank that owns the 2000 L capacity and that the water system cannot be used to fuel or the tank to water without a live gate rejecting it.

3. **Best and worst conditions.** Best is a full, cool tank bought in bulk tiers before a busy field week and a thawed, accessible water point; worst is a tank near the 5 L reserve during harvest, an elevator emergency fill at +20¢/L, a frozen stock-water source, or a flood-damaged pump. Verify `dieselQuoteCentsPerL`, `scheduleFuelDelivery`, `machineFuelBurnL` and `waterFreezeFraction` consume persisted state and weather, and that `buildObservation` publishes tank level, reserve, price and freeze forecast before the agent runs dry or the stock freezes.

4. **Settings and calibration.** The buying settings are the delivery size, the bulk tier chosen and the delivery time; the water settings are the heated trough and rotation schedule. Verify the 120¢/L base, 15¢/L delivery charge, 2%@500 L and 5%@1000 L discounts, +20¢/L elevator premium and next-morning scheduling are all applied by a live quote/delivery path rather than documented constants. Check that the 5 L reserve cannot be consumed by a caller and that a caller cannot self-assign a bulk discount for a small order.

5. **Operation and capacity.** Fuel and water are consumed continuously over the season. Verify each `machineFuelBurnL` debits integer litres from the tank, that refusals occur when only the 5 L reserve remains, that `scheduleFuelDelivery` queues a dated next-morning activation rather than instantly minting litres, and that one delivery cannot be claimed twice. Check that water consumption and heated-trough operation consume energy or labour through a reachable work order, and that a rejected operation leaves levels and cash unchanged.

6. **Wear, service and breakdown.** Both utilities age and can fail: pumps, lines, tank seals and trough heaters. Verify condition decays from use and weather, that `applyStructureWeatherDamage` reaches the tank and water system through live callers, and that a failed water system actually stops stock water rather than only showing a status label. Check that service actions are reachable with cost and time and that a failed utility is observable with a specific code.

7. **Repair and parts.** Restore a failed utility through real repair. Verify `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` exposes the tank and water system with matching provider-visible schemas, that repair restores condition and clears damage for a real price and delay, and that parts and labour post to the ledger once. Check the availability predicate and that a second claim in the same tick cannot mint condition or erase damage twice.

8. **Winter, cold and storm exposure.** Winter is the defining water hazard and storms/floods the defining tank hazard. Verify `waterFreezeFraction` rises from persisted cold so stock water freezes unless `waterSystemStatus` reflects a heated trough or a rotation that avoids refusal, that `protectAssetsFromFlood` is a reachable mitigation for a flooded tank or pump, and that storm damage changes condition. Check that the freeze event is observable and that the agent has a recoverable path before livestock are without water or fuel is lost.

9. **Interaction with crops, livestock and storage.** Fuel and water are inputs to other entities: machines need the tank to plant, harvest and haul; livestock need the water system to drink. Verify a dry tank actually stops or throttles field work, a frozen water point actually causes stock to refuse or lose condition, and that `runTick` carries these effects into work-order completion and herd detail. Check that the same litre is not both burned and resold, that hauling fuel reaches the delivered grain's cost, and that a water or fuel outage has a specific, non-destructive rejection code.

10. **Resale, auction and NAV.** At condition 80 the tank resales for 300000¢ and at condition 70 the water system for 500000¢, but real disposal prices actual condition. Verify `resaleValueAtCondition` and `auctionRealisedGrossCents` are live callers of a sell action, that the price comes from source truth rather than a caller label, and that cash and NAV post once. Check that a damaged or flooded utility is worth less than a sound one, that disposal removes the asset and any remaining fuel/water inventory, and that `scoreFarmRun` counts both assets correctly.

11. **Failure modes and recovery.** The distinct failures are running below the 5 L reserve, an overpriced elevator fill, an unclaimed next-morning delivery, frozen stock water, a flooded pump, a double delivery claim and a double sale. Verify each has a specific non-destructive rejection code and a recovery path: reduce work, order in bulk, wait for morning, heat or rotate water, repair, re-list. Check `assertStateInvariants` conserves litres, prevents a delivery from posting cash twice, and prevents a disposed utility from still supplying fuel or water; a rejected operation must leave levels, cash and inventory unchanged.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through diesel purchases at the quoted tiers and delivery fees, bulk discounts, elevator premium, fuel burn by machine, heated-trough energy and water maintenance, storm/flood damage and repair, and condition-driven resale. Repeat a second year to prove price, freeze, condition and reserve memory are durable, and prove guard paths fail safely (empty tank, frozen water, flood, broken pump). Use `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants` to confirm the tank, the water system and their receivables survive the next tick and the year boundary. Do not infer utility profitability from the scripted reference or from one seed; report technical support and economic viability separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` — that the 120¢/L base, 15¢/L delivery, 2%@500 L, 5%@1000 L and +20¢/L elevator premium are computed by a live quote path and not caller-controlled.
- `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery` — that a delivery queues for the next morning with a dated activation, respects the 2000 L tank, and cannot be double-claimed.
- `src/farmbench/engine/machinery.ts#machineFuelBurnL` — that fuel burn debits the persisted tank, honours the 5 L reserve, and actually gates field work.
- `src/farmbench/engine/water-operations.ts#waterSystemStatus` — that the farmstead supply and freeze state are real persisted values with a live caller and that livestock refusal follows from them.
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` — that storm/flood damage and protection reach the tank and water system through live callers.
- `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` — that repair of the tank and water system is provider-visible with matching schemas and restores condition once.
- `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` — that utility resale/auction pay condition-driven truth once and remove the assets from inventory.
- `src/farmbench/engine/scenario.ts#STRUCTURES`, `src/farmbench/engine/state/storage-state.ts#StructureState` — that the fuel tank and water system have distinct, persisted state from other structures.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that fuel, water, prices and receivables survive the next tick and the year boundary.

## 5. Scope guardrails

Keep scope focused on the diesel tank and farmstead water system and the systems that make them work. Do not audit engine design, irrigation scheduling, animal genetics or a processing line except where fuel or water directly feeds a machine or an animal. Hired labour and contractors are capacity inputs here, not management simulations. The price tiers, the 5 L reserve and the winter-freeze refusal must be proved as live mechanics, not accepted as documentation. Do not treat the farmer's home life, family or succession as in scope. If a utility helper is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/fuel-tank-and-water-system/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` are newly exported cold-start/cold-wear authorities; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is now a provider-visible tool with explicit non-destructive lay-up codes. `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` is the live state-derived refuel quote authority.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally on every phase in every ruleset.
- The absent-symbol claims are resolved: scheduleFuelDelivery, dieselQuoteCentsPerL and FUEL_TANK_RESERVE_L = 5 all have live callers.
Remaining caveats: FS-01 (yard fuel capacity is gated by `YARD_TANK_CAPACITY_L`, not the persisted tank's existence, condition or capacity) remains High; FS-02 (water-system failure threshold disagrees with the shared structure threshold) and FS-03 (opening NAV anchors exceed the cash realisation) remain Medium; no runtime probe was performed.
