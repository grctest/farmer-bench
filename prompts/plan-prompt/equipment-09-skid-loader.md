# Prompt: The skid loader (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `skid_loader` machine "Skid loader"**. This is not a machinery strategy, a whole-farm season, a construction strategy, or a contractor-hire simulation. The question is whether this **one machine** is simulated end to end: its catalog identity and loader tier T1, its purchase/used/lease prices and zero-day lead time, its `construct` capability and the infrastructure jobs it enables, the ground and weather that wear it or spare it, its settings and attachment changes, its 5 L/h burn and 70 L tank, the wear/service/breakdown clock, parts and repair downtime, winter lay-up and cold starts, the interaction with farm structures and fixed assets it builds or repairs, its resale/auction/NAV path, its failure modes and recovery, and its profit, invariants and repeatability. Everything about the skid loader that a benchmark farmer would need to reason about is in scope; everything that is not the loader is out of scope except where a loader action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — machine catalog, loader tier, engine hours, wear and service intervals.
- `lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/catalog-loaders.md` — `skid_loader` load, `EQUIPMENT_OPERATIONS` and `validateMachine`.
- `lat.md/land-water.md#Farm utilities` — `construct` work orders, structure condition, storm damage and repair.
- `lat.md/land-water.md`, `lat.md/weather.md` — trafficability, mud water fraction, frost and cold-season wear multiplication.
- `lat.md/crop-operations.md#Hauling and storage` — bins, silos and the spoilage effect of a failed structure.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — purchase, lease, maintenance, resale, NAV and scoring.
- `lat.md/machinery-labor.md#Acquisition and auctions` — buy/sell, used condition at mint, auction commission and lien release.
- `lat.md/machinery-labor.md#Fuel and logistics` — diesel pricing, bulk discounts and the yard tank.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — exposed machine, repair-structure and refuel tools.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/tools.md#Observations`, `lat.md/simulation.md#Tick ordering` — state, observations and settlement.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete skid-loader construction year is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season through tool calls with the goal of using a skid loader profitably for construction and infrastructure jobs that protect the farm's fixed assets. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. The agent buys the loader at 3,000,000¢ new, 1,575,000¢ used (minted at condition 58 and 2000 engine hours) or 67,500¢ lease with a 0-day lead, binds it to `construct` work that restores structure condition and resale, watches mud and frost before forcing a site, keeps the 70 L tank topped at 5 L/h from the yard supply, services every 100 engine-hours or 500 km, lays it up for winter, and sells or auctions it without leaking NAV. The loader is machine capacity, not an operator, a household or a management simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the skid loader

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these skid-loader-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The catalog ID is `skid_loader`, display name `Skid loader`, a loader of tier T1. Verify `parseEquipmentCatalog` loads it, `EQUIPMENT_OPERATIONS` lists `construct`, `validateMachine` admits it, and `get_machinery_status` exposes its condition and hours. Trace `buy_machine` at 3,000,000¢ new, 1,575,000¢ used and 67,500¢ lease with a 0-day lead, confirm a used unit is minted at condition 58 / 2000 engine hours and that the 0-day lead makes it immediately available. Check cash, inventory and NAV post once.

2. **Work enabled and compatibility (power, mount, crop scope, headers/options).** The loader carries `construct` and drives infrastructure jobs. Verify `checkMachineConfigure` binds it only to construction work and that an attachment switch costs 0.5 h with 8 kph switch travel, so bucket, blade or forks are distinct configured states rather than free labels. Check a bound `construct` work order actually changes a structure's persisted condition rather than only emitting a notice, and that a non-construction job is refused.

3. **Best and worst field conditions (trafficability, mud, frost, wear, fuel).** Best is a dry, trafficable site inside the 70 L tank radius; worst is mud with water fraction ≥0.85 (wear ×2.5), frozen ground below 2 °C (×1.6), or a forced untrafficable site (×1.5). Verify `applyMachineWear` computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` with cold-season `wearFactor` 4 versus warm 0.5, that `machineGrounded`/`GROUNDED_CONDITION` stops impossible work, and that `machineFuelBurnL` debits 5 L/h against the tank.

4. **Settings and calibration: best and worst.** Best is correct attachment, ballast and tyre pressure inside the 365-day tyre interval; worst is a mismatched attachment or a stale calibration. Verify `calibrate_equipment` with `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` resets the clock and that `configure_machine` records the attachment rather than trusting a caller label. Check that a job requiring an attachment the loader does not have is rejected with an actionable configuration path.

5. **Operation, capacity, buffers and refuelling.** The loader burns 5 L/h from a 70 L tank. Verify `refuel` draws from the 2000 L yard tank with a 5 L reserve, that `dieselQuoteCentsPerL` quotes the catalog diesel base while `deliveredFuelPriceCentsPerL` applies 15¢/L delivery and the bulk tier (2% at 500 L, 5% at 1000 L), and that the elevator pump adds 20¢/L where relevant. Check a fuel outage gates the job with an actionable refuel path, and that litres and cents are integers with no caller-controlled price.

6. **Wear, service and breakdown.** Verify `machineHoursUntilService` triggers at 100 engine-hours or 500 km, `machineMaintenanceCostCents` charges the condition-gain repair quote (floored at the restored NAV), and `breakdownHazard = min(.25, .01 + .15 × ((100 − condition)/100) × min(1, hours/10))` is capped at .6 under neglect or cold. A breakdown mid-construction must set `outOfService` with readiness in 2 days (5 if condition <20) and pause bound work orders, with `schedule_maintenance` as the actionable recovery.

7. **Repair and parts.** Verify `repair_machine` quotes through `repairQuoteCents` and `repairNetNavCents`, with downtime of 2 or 4 days plus a parts delay of 0 in stock / 5 at peak / 2 otherwise, −1 express and −1 yard, floored at 1 day. Check express costs 1.5×, yard repair costs half the cash quote and needs a spare-parts lot plus a worker of skill ≥0.5 for 4 crew-hours. Distinguish repairing the loader from `repair_structure`: the latter restores a building's condition and resale with storm damage capped at 40%, and a failed bin or silo adds 0.25 spoilage each.

8. **Winter lay-up and cold start.** Verify `lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` of 8500¢ and `applyMachineLayUp` is invoked by the machinery system at Night. A cold start with summer diesel in a freeze must carry `coldStartFailureRisk` 0.25, and `machineColdExposureLossPct` may take up to 8% per night for at most 6 exposures a year; confirm these consume persisted state rather than only a notice.

9. **Interaction with storage/handling or the enterprise it serves.** The loader's output is fixed-asset resilience: its `construct` work restores structures that protect stored grain. Verify `repair_structure` is a real consumer of a loader-bound construction job, that structure repair restores condition and resale, and that a failed bin or silo raises spoilage by 0.25 each in the storage chain. Check `storageCapacityAvailable` and `hire_contractor` provide the downstream read and a fallback, so no structure is repaired by a job the loader never performed.

10. **Resale, auction and NAV value.** Trace `sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents` and `auctionSettlement`. Auction must net 3% commission plus 15000¢ transport, depreciate roughly 4%/yr to a floor of 0.4, apply ±10% noise, charge 7500¢ to relist and honour the lien-release gate. Confirm cash, receivable and NAV post once and no buyer can supply a price.

11. **Failure modes and recovery.** Enumerate breakdown, empty tank, grounded site, mismatched attachment, cold-start refusal, missing parts, a structure still failing after a partial job, storm damage exceeding the 40% cap and lien-blocked sale. Verify each rejection code is specific, non-destructive and leaves an actionable next tool (`refuel`, `configure_machine`, `repair_machine`, `repair_structure`, `lay_up_machine`, lien release); verify a rejected construction rolls back without restoring condition for free, consuming hours or cash, and cannot crash the harness.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through purchase or lease, fuel at the quoted rates, maintenance, repair, lay-up and sale or auction, weighed against the structure condition and resale preserved by its work. Repeat a second season to prove hours, condition and the 100-hour service clock persist, and prove guard paths fail safely (mud, frost, empty tank, breakdown, cold start, failed structure). Verify `assertStateInvariants` and `scoreFarmRun` include the loader, the structures it touched and their NAV; report technical support and economic viability separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `src/farmbench/catalog/equipment.ts#validateMachine` — that `skid_loader` loads once, exposes `construct` and is a valid T1 loader with a 0-day lead.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` — that wear, grounding, fuel, service and breakdown use the exact mechanics.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`, `src/farmbench/engine/equipment-acquisition.ts#sellMachine` — that the three prices, 0-day lead and used mint condition are enforced by the handler.
- `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#repairNetNavCents`, `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`, `src/farmbench/engine/machinery.ts#auctionSettlement` — that configure, repair and sale economics are persisted and caller-proof.
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS`, `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` — that the tyre interval, cold starts and exposure gates are live.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` — that lay-up and scheduled service run at Night.
- `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` — that storage, refuel, structure-repair and status tools are exposed once with complete schemas.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that loader state, structure condition and NAV survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the skid loader and the systems that make its construction work real. Audit structures, bins, silos and contractors only where a loader action directly depends on them (a `construct` work order, a structure condition change, a spoilage consequence, a fallback). Structure repair is the loader's output, not a building-management simulation. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/skid-loader/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` are newly exported cold-start/cold-wear authorities; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is now a provider-visible tool with explicit non-destructive lay-up codes.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional Night pass in every ruleset.
- config-obs and struct-spread are resolved: status publishes configure/installedOptions and repairStructureToolEntries checks delivered/grounded/outOfService/laidUp state.
Remaining caveat: SKL-F01 (configure accepts an unowned catalog attachment) remains Medium and no High or Critical finding remains open; no runtime probe was performed.
