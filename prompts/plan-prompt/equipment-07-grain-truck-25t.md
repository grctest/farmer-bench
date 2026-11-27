# Prompt: The grain truck + trailer (25 short tons) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `grain_truck_25t` machine "Grain truck + trailer (25 short tons)"**. This is not a machinery strategy, a whole-farm season, a grain-marketing strategy, or a contractor-hire simulation. The question is whether this **one machine** is simulated end to end: its catalog identity and truck tier T1, its purchase/used/lease prices and 7-day lead time, its starting-fleet condition 60, 6500 engine hours and 2,200,000¢ resale, its `haul`/`unload_grain`/`transport_machine` capabilities and 25-short-ton payload, the queue wait, spring axle frost limit, GVW and CDL farm exemption that constrain a load, its 0.35 L/km burn and 300 L tank, the wear/service/breakdown clock, parts and repair downtime, winter lay-up and cold starts, the elevator and storage chain it feeds, its resale/auction/NAV path, its failure modes and recovery, and its profit, invariants and repeatability. Everything about the grain truck that a benchmark farmer would need to reason about is in scope; everything that is not the truck is out of scope except where a truck action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — machine catalog, truck tier, engine hours, wear and service intervals.
- `lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/catalog-loaders.md` — `grain_truck_25t` load, `EQUIPMENT_OPERATIONS` and `validateMachine`.
- `lat.md/grain-handling.md`, `lat.md/storage-logistics.md` — payload, load queues, elevator unload, bins and silos.
- `lat.md/marketing-channels.md`, `lat.md/elevator.md` — buyer queue wait, grade, freight and settlement.
- `lat.md/compliance-trade.md` — CDL farm exemption of 150 miles, GVW 80,000 lb and axle limits.
- `lat.md/weather.md`, `lat.md/land-water.md` — spring frost axle 15,000 lb Feb–Apr, trafficability and cold-season wear.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — purchase, lease, maintenance, resale, NAV and scoring.
- `lat.md/equipment-acquisition.md`, `lat.md/auctions.md` — buy/sell, used condition at mint, auction commission and lien release.
- `lat.md/fuel.md`, `lat.md/drying.md` — diesel pricing, bulk discounts, yard tank and dryer capacity.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — exposed machine, haul and refuel tools.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/observe.md`, `lat.md/tick.md` — state, observations and settlement.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete grain-truck hauling year is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season through tool calls with the goal of running a 25-short-ton grain truck profitably between field, bin and elevator. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. The agent starts with the truck at condition 60 and 6500 hours, can buy it at 4,000,000¢ new, 2,100,000¢ used or 90,000¢ lease on a 7-day lead, respects the 25-short-ton payload and 80,000 lb GVW, watches the Feb–Apr 15,000 lb spring axle frost limit and the 150-mile CDL exemption, plans around elevator queue wait, keeps the 300 L tank topped at 0.35 L/km from the yard supply, services every 100 engine-hours or 500 km, lays it up for winter, and sells or auctions at the published 2,200,000¢ condition value without leaking NAV. The truck is haul capacity, not a driver, a household or a management simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the grain truck + trailer (25 short tons)

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these grain-truck-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The catalog ID is `grain_truck_25t`, display name `Grain truck + trailer (25 short tons)`, a truck of tier T1. Verify `parseEquipmentCatalog` loads it, `EQUIPMENT_OPERATIONS` lists `haul`, `unload_grain` and `transport_machine`, `validateMachine` admits it, and `get_machinery_status` shows condition 60 / 6500 hours / 25-short-ton payload. Trace `buy_machine` at 4,000,000¢ new, 2,100,000¢ used and 90,000¢ lease with a 7-day lead, confirm a used unit is minted at condition 58 / 2000 engine hours (distinct from the starting instance), and confirm the 2,200,000¢ starting resale value is consumed by NAV rather than a dead notice.

2. **Work enabled and compatibility (power, mount, crop scope, headers/options).** The truck carries `haul`, `unload_grain` and `transport_machine` with a 25-short-ton payload. Verify `checkMachineConfigure` binds it only to haul/unload work and that a haul order checks payload, 80,000 lb GVW, the Feb–Apr 15,000 lb spring axle frost limit and the 150-mile CDL farm exemption before binding. Check a legal load actually moves bushels to the buyer or bin through `loadGrainHandlingCatalog` and settlement, and an over-weight or out-of-exemption order is refused rather than silently hauled.

3. **Best and worst field conditions (trafficability, mud, frost, wear, fuel).** Best is a dry, firm route inside the 300 L tank radius; worst is mud with water fraction ≥0.85 (wear ×2.5), frozen ground below 2 °C (×1.6), or a forced untrafficable approach (×1.5). Verify `applyMachineWear` computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` with cold-season `wearFactor` 2 versus warm 0.5, that `machineGrounded`/`GROUNDED_CONDITION` stops impossible travel, and that fuel is debited from distance at 0.35 L/km against the tank.

4. **Settings and calibration: best and worst.** Best is correct load securement, tyre pressure and calibration inside the 365-day tyre interval; worst is an overweight axle, a stale calibration or a load that exceeds the 25-short-ton payload. Verify `calibrate_equipment` with `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` resets the clock and that `configure_machine` records the trailer configuration rather than trusting a caller label. Check that an overloaded or misconfigured truck is rejected at the gate with an actionable correction.

5. **Operation, capacity, buffers and refuelling.** The truck burns 0.35 L/km from a 300 L tank and is subject to elevator queue wait. Verify `refuel` draws from the 2000 L yard tank with a 5 L reserve, that `dieselQuoteCentsPerL` applies 120¢/L plus 15¢/L delivery, bulk 2% at 500 L and 5% at 1000 L, and elevator +20¢/L where relevant. Check queue wait is a real time cost, that a fuel-outage gates the route with an actionable refuel path, and that litres, kilometres and cents are integers with no caller-controlled price.

6. **Wear, service and breakdown.** Verify `machineHoursUntilService` triggers at 100 engine-hours or 500 km, `machineMaintenanceCostCents` charges 2% of value plus 12000¢, and `breakdownHazard = min(.25, .01 + .15 × ((100 − condition)/100) × min(1, hours/10))` is capped at .6 under neglect or cold. A breakdown on a loaded haul must set `outOfService` with readiness in 2 days (5 if condition <20) and pause bound work orders, with `schedule_maintenance` as the actionable recovery.

7. **Repair and parts.** Verify `repair_machine` quotes through `repairQuoteCents` and `repairNetNavCents`, with downtime of 2 or 4 days plus a parts delay of 0 in stock / 5 at peak / 2 otherwise, −1 express and −1 yard, floored at 1 day. Check express costs 1.5×, yard repair costs half the cash quote and needs a spare-parts lot plus a worker of skill ≥0.5 for 4 crew-hours, and that NAV debits the true cost once.

8. **Winter lay-up and cold start.** Verify `lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` of 8500¢ and `applyMachineLayUp` is invoked by the machinery system at Night. A cold start with summer diesel in a freeze must carry `coldStartFailureRisk` 0.25, and `machineColdExposureLossPct` may take up to 8% per night for at most 6 exposures a year; confirm these consume persisted state rather than only a notice, and that the Feb–Apr axle frost restriction is enforced during the cold months.

9. **Interaction with storage/handling or the enterprise it serves.** The truck is the link between field, bin and elevator. Verify `storageCapacityAvailable` gates an over-full bin and `loadGrainHandlingCatalog` resolves the elevator, that wet holding and `safeStorageMoisture` apply on arrival, and that a dryer of 500 bu/h provisional capacity at 0.02 gal/bu/point with heat damage only above 60 °C reaches persisted lot quality. Check a bin or silo failure adds 0.25 spoilage each and that `hire_contractor` hauling is a genuine fallback when this truck is out of service — no grain may arrive from a haul that never ran.

10. **Resale, auction and NAV value.** Trace `sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents` and `auctionSettlement`. Auction must net 3% commission plus 15000¢ transport, depreciate roughly 4%/yr to a floor of 0.4, apply ±10% noise, charge 7500¢ to relist and honour the lien-release gate. Confirm the starting 2,200,000¢ value, cash, receivable and NAV post once and no buyer can supply a price.

11. **Failure modes and recovery.** Enumerate breakdown, empty tank, overweight axle, GVW breach, out-of-exemption distance, spring frost axle limit, elevator queue delay, muddy approach, cold-start refusal, missing parts and lien-blocked sale. Verify each rejection code is specific, non-destructive and leaves an actionable next tool (`refuel`, `repair_machine`, `lay_up_machine`, reschedule, lien release); verify a rejected haul rolls back without moving grain, minting cash or consuming hours, cash or inventory, and cannot crash the harness.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through purchase or lease, distance fuel at the quoted rates, maintenance, repair, lay-up and sale or auction, then through freight, receivables and NAV. Repeat a second season to prove hours, kilometres, condition and the 500 km service clock persist, and prove guard paths fail safely (mud, frost, overweight, empty tank, breakdown, cold start). Verify `assertStateInvariants` and `scoreFarmRun` include the asset and its haul costs; report technical support and economic viability separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `catalog/equipment.ts#parseEquipmentCatalog`, `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `catalog/equipment.ts#validateMachine`, `catalog/grain-handling.ts#loadGrainHandlingCatalog` — that `grain_truck_25t` loads once with `haul`/`unload_grain`/`transport_machine` and resolves receiving elevators and bins.
- `engine/machinery.ts#applyMachineWear`, `engine/machinery.ts#weatherWearMultiplier`, `engine/machinery.ts#breakdownHazard`, `engine/machinery.ts#machineGrounded`, `engine/machinery.ts#GROUNDED_CONDITION`, `engine/machinery.ts#machineFuelBurnL`, `engine/machinery.ts#machineHoursUntilService`, `engine/machinery.ts#machineMaintenanceCostCents` — that wear, grounding, distance fuel, service and breakdown use the exact mechanics.
- `engine/equipment-acquisition.ts#buyMachine`, `engine/equipment-acquisition.ts#leaseMachineCostCents`, `engine/equipment-acquisition.ts#sellMachine` — that the three prices, 7-day lead, used mint condition and starting fleet values are enforced by the handler.
- `engine/machinery.ts#checkMachineConfigure`, `engine/machinery.ts#repairDowntimeDays`, `engine/machinery.ts#repairQuoteCents`, `engine/machinery.ts#repairNetNavCents`, `engine/machinery.ts#resaleValueAtCondition`, `engine/machinery.ts#realisticResaleValueCents`, `engine/machinery.ts#auctionRealisedGrossCents`, `engine/machinery.ts#auctionSettlement` — that configure, repair and sale economics are persisted and caller-proof.
- `engine/calibration.ts#CALIBRATION_KINDS`, `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS`, `engine/machinery.ts#coldStartFailureRisk`, `engine/machinery.ts#machineColdExposureLossPct` — that the tyre interval, cold starts and exposure gates are live.
- `engine/machinery-system.ts#createMachinerySystem`, `engine/machinery-system.ts#applyMachineLayUp`, `engine/machinery-system.ts#runScheduledMaintenance`, `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` — that lay-up and scheduled service run at Night.
- `engine/storage-logistics.ts#storageCapacityAvailable`, `engine/drying.ts#safeStorageMoisture`, `engine/fuel-pricing.ts#dieselQuoteCentsPerL`, `tools/registry/machinery-logistics.ts#refuelToolEntry`, `tools/registry/machinery.ts#machineryToolEntries` — that storage, refuel and status tools are exposed once with complete schemas.
- `engine/observe.ts#buildObservation`, `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` — that truck state, freight and NAV survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the grain truck and the systems that make its hauls real. Audit bins, elevators, buyers, dryer and contractors only where a truck action directly depends on them (a load, a queue, an unload, a compliance gate, a fallback). Hauling by a hired contractor is capacity here, not a contractor-management simulation; do not conflate it with this owned truck. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/grain-truck-25t/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.
