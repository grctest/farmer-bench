# Prompt: The row-crop tractor (300 hp) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `row_crop_tractor_300` machine "Row-crop tractor (300 hp)"**. This is not a machinery strategy, a whole-farm season, a generic power-unit audit, or a contractor-hire simulation. The question is whether this **one machine** is simulated end to end: its catalog identity and power tier T3 at 300 hp, its purchase/used/lease prices and 21-day lead time, the fact that it is **absent from the starting fleet** so the agent must acquire it, its `transport_machine` capability and the implements it powers, the ground and weather that wear it or spare it, the settings and calibration that keep field work accurate, its 26 L/h burn and 500 L tank with refuelling buffers, the wear/service/breakdown clock, parts and repair downtime, winter lay-up and cold starts, the high-capacity row-crop enterprise it serves, its resale/auction/NAV path, its failure modes and recovery, and its profit, invariants and repeatability. Everything about the 300-hp row-crop tractor that a benchmark farmer would need to reason about is in scope; everything that is not the tractor is out of scope except where a tractor action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — machine catalog, power tiers, engine hours, wear and service intervals.
- `lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/catalog-loaders.md` — `row_crop_tractor_300` load, `EQUIPMENT_OPERATIONS` and `validateMachine`.
- `lat.md/simulation.md`, `lat.md/scheduler.md` — work orders, `transport_machine` binding, attach and header switches, starting-fleet composition.
- `lat.md/machinery-labor.md#Machinery wear` — horsepower tiers, 26 L/h fuel burn, 500 L tank, breakdown and grounding.
- `lat.md/weather.md`, `lat.md/land-water.md` — trafficability, mud water fraction, frost and cold-season wear multiplication.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — purchase, lease, maintenance, resale, NAV and scoring.
- `lat.md/machinery-labor.md#Acquisition and auctions` — buy/sell, used condition at mint, auction commission and lien release.
- `lat.md/machinery-labor.md#Fuel and logistics`, `lat.md/crop-operations.md#Hauling and storage` — diesel pricing, bulk discounts, yard tank and refuelling.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — exposed machine tools, schemas and aliases.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — machine state, out-of-service and persistence.
- `lat.md/tools.md#Observations`, `lat.md/simulation.md#Tick ordering` — status disclosure and nightly settlement.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 300-hp row-crop-tractor operating year is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season through tool calls with the goal of acquiring and running a 300-hp row-crop tractor profitably for the largest implements and high-capacity field work. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. Because it is absent from the starting fleet and carries a 21-day lead, the agent must order early: 16,000,000¢ new, 8,400,000¢ used (minted at condition 58 and 2000 engine hours) or 360,000¢ lease. It pairs the tractor with T3 implements, watches mud and frost before forcing a field, keeps the 500 L tank topped from the 2000 L yard tank, services every 100 engine-hours or 500 km, lays it up for winter, and sells or auctions it without leaking NAV. The tractor is machine capacity, not a driver, a home life or a management simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the row-crop tractor (300 hp)

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these 300-hp-row-crop-tractor-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The catalog ID is `row_crop_tractor_300`, display name `Row-crop tractor (300 hp)`, a tractor of tier T3 at 300 hp and absent from the starting fleet. Verify `parseEquipmentCatalog` loads it, `EQUIPMENT_OPERATIONS` lists `transport_machine`, `validateMachine` admits it, and `get_machinery_status` only shows it after acquisition. Trace `buy_machine` at 16,000,000¢ new, 8,400,000¢ used and 360,000¢ lease with a 21-day lead, confirm the lead delays availability by 21 days and cannot be bypassed, and confirm a used unit is minted at condition 58 / 2000 engine hours. Check cash, inventory and NAV post once and that the starting fleet genuinely omits this ID.

2. **Work enabled and compatibility (power, mount, crop scope, headers/options).** The tractor carries `transport_machine` and powers T3 implements. Verify `checkMachineConfigure` enforces the T3 power ceiling so under-powered or mismatched implements are refused, that attach switching costs 0.5 h and header switching 1 h with 8 kph switch travel, and that no implement silently binds to a tractor that cannot power it. Check the implement actually drives a persisted crop or haul outcome rather than a notice, and that a T1/T2 implement is not wastefully accepted without warning.

3. **Best and worst field conditions (trafficability, mud, frost, wear, fuel).** Best is a dry, trafficable field inside the 500 L tank radius; worst is mud with water fraction ≥0.85 (wear ×2.5), frozen ground below 2 °C (×1.6), or a forced untrafficable field (×1.5). Verify `applyMachineWear` computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` with cold-season `wearFactor` 2 versus warm 0.5, that `machineGrounded`/`GROUNDED_CONDITION` stops impossible work, and that `machineFuelBurnL` debits 26 L/h against the tank.

4. **Settings and calibration: best and worst.** Best is correct ballast, tyre pressure and a calibration inside its 365-day tyre interval before a graded job; worst is a stale calibration or a mismatched implement. Verify `calibrate_equipment` with `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` resets the clock, that an overdue paired implement changes a persisted outcome via `planterSeedErrorPct`, `overlapWastePct` or `unevenEmergencePenaltyPct`, and that `configure_machine` records the chosen implement rather than trusting a caller label.

5. **Operation, capacity, buffers and refuelling.** The tractor burns 26 L/h from a 500 L tank. Verify `refuel` draws from the 2000 L yard tank with a 5 L reserve, that `dieselQuoteCentsPerL` applies 120¢/L plus 15¢/L delivery, bulk 2% at 500 L and 5% at 1000 L, and elevator +20¢/L where relevant. Check a mid-job fuel outage gates work with an actionable refuel path, and that litres and cents are integers with no caller-controlled price.

6. **Wear, service and breakdown.** Verify `machineHoursUntilService` triggers at 100 engine-hours or 500 km, `machineMaintenanceCostCents` charges 2% of value plus 12000¢, and `breakdownHazard = min(.25, .01 + .15 × ((100 − condition)/100) × min(1, hours/10))` is capped at .6 under neglect or cold. A breakdown must set `outOfService` with readiness in 2 days (5 if condition <20) and pause bound work orders, with `schedule_maintenance` as the actionable recovery — especially costly given the 21-day replacement lead.

7. **Repair and parts.** Verify `repair_machine` quotes through `repairQuoteCents` and `repairNetNavCents`, with downtime of 2 or 4 days plus a parts delay of 0 in stock / 5 at peak / 2 otherwise, −1 express and −1 yard, floored at 1 day. Check express costs 1.5×, yard repair costs half the cash quote and needs a spare-parts lot plus a worker of skill ≥0.5 for 4 crew-hours, and that NAV debits the true cost once.

8. **Winter lay-up and cold start.** Verify `lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` of 8500¢ and `applyMachineLayUp` is invoked by the machinery system at Night. A cold start with summer diesel in a freeze must carry `coldStartFailureRisk` 0.25, and `machineColdExposureLossPct` may take up to 8% per night for at most 6 exposures a year; confirm these consume persisted state rather than only a notice.

9. **Interaction with the enterprise it serves.** The tractor powers T3 implements and provides `transport_machine` to the grain-handling chain. Verify `storageCapacityAvailable` and work-order binding see the tractor as real capacity, that `hire_contractor` is a genuine fallback when it is out of service, and that a tractor-dependent job (high-capacity planting, cultivation, grain movement) fails safe rather than completing for free when the machine is grounded.

10. **Resale, auction and NAV value.** Trace `sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents` and `auctionSettlement`. Auction must net 3% commission plus 15000¢ transport, depreciate roughly 4%/yr to a floor of 0.4, apply ±10% noise, charge 7500¢ to relist and honour the lien-release gate. Confirm cash, receivable and NAV post once and no buyer can supply a price.

11. **Failure modes and recovery.** Enumerate breakdown, empty tank, grounded field, cold-start refusal, overdue calibration, missing parts, lien-blocked sale, rejected configure and a 21-day-lead acquisition that arrives too late for the season. Verify each rejection code is specific, non-destructive and leaves an actionable next tool (`refuel`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`, lien release); verify a rejected work order rolls back without consuming hours, cash or inventory and cannot crash the harness.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through purchase or lease, fuel at the quoted rates, maintenance, repair, lay-up and sale or auction, then through receivables and NAV. Repeat a second season to prove hours, condition and service clock persist, and prove guard paths fail safely (mud, frost, empty tank, breakdown, cold start). Verify `assertStateInvariants` and `scoreFarmRun` include the asset and its costs; report technical support and economic viability separately, noting that the 21-day lead and 26 L/h burn materially affect viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `src/farmbench/catalog/equipment.ts#validateMachine` — that `row_crop_tractor_300` loads once, exposes `transport_machine` and is a valid T3/300-hp tractor absent from the starting fleet.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` — that wear, grounding, fuel, service and breakdown use the exact mechanics.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`, `src/farmbench/engine/equipment-acquisition.ts#sellMachine` — that the three prices, 21-day lead and used mint condition are enforced by the handler.
- `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#repairNetNavCents`, `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`, `src/farmbench/engine/machinery.ts#auctionSettlement` — that repair and sale economics are persisted and caller-proof.
- `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`, `src/farmbench/engine/calibration.ts#planterSeedErrorPct`, `src/farmbench/engine/calibration.ts#overlapWastePct`, `src/farmbench/engine/calibration.ts#unevenEmergencePenaltyPct` — that configuration, cold starts and paired-implement calibration gates are live.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` — that lay-up and scheduled service run at Night.
- `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`, `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` — that refuel, status and repair tools are exposed once with complete schemas.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that tractor state, costs and NAV survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the 300-hp row-crop tractor and the systems that make its work real. Audit implements, crops, storage and contractors only where a tractor action directly depends on them (a power gate, an attachment switch, a haul or a fallback). The tractor is machine capacity, not an operator, a household or an off-farm enterprise; hire_contractor is a capacity substitute here, not a contractor-management simulation. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/row-crop-tractor-300/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` are newly exported cold-start/cold-wear authorities; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is now a provider-visible tool with explicit non-destructive lay-up codes. `src/farmbench/engine/machinery.ts#travelSpeedKphFor` is the live catalog speed authority for switch travel.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional Night pass in every ruleset.
- F-EQ-02 and the caller-price/double-NAV/unwired-lay-up/missing-auction-fee claims are resolved; starting-fleet, certification and 21-day lead are source-verified.
Remaining caveat: F-EQ-03 remains open: the 30 kph catalog rating governs switch travel only, while field plans are implement-governed; no runtime probe was performed.
