# Prompt: The self-propelled sprayer (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `sprayer_self_propelled` machine "Self-propelled sprayer"**. This is not a machinery strategy, a whole-farm season, a crop-protection strategy, or a contractor-hire simulation. The question is whether this **one machine** is simulated end to end: its catalog identity and sprayer tier T3, its purchase/used/lease prices and 35-day lead time, its `spray` plus `transport_machine` capabilities, the ground and weather that make a spray pass legal or ruinous, its 180-day calibration clock and the over-application and overlap waste that follow an overdue unit, its 12 L/h burn and 400 L tank, the wear/service/breakdown clock, parts and repair downtime, winter lay-up and cold starts, the crop-protection enterprise it serves and the certifications that gate a pass, its resale/auction/NAV path, its failure modes and recovery, and its profit, invariants and repeatability. Everything about the sprayer that a benchmark farmer would need to reason about is in scope; everything that is not the sprayer is out of scope except where a sprayer action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — machine catalog, sprayer tier, engine hours, wear and service intervals.
- `lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/catalog-loaders.md` — `sprayer_self_propelled` load, `EQUIPMENT_OPERATIONS` and `validateMachine`.
- `lat.md/simulation.md`, `lat.md/scheduler.md` — spray work orders, operator certification gates, `spray` and `transport_machine` binding.
- `lat.md/calibration.md`, `lat.md/crop-protection.md` — the 180-day sprayer interval, over-application, overlap, `SPRAYER_UNCALIBRATED` and crop_protection settlement.
- `lat.md/weather.md`, `lat.md/land-water.md` — trafficability, mud water fraction, frost, wind and cold-season wear multiplication.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — purchase, lease, maintenance, resale, NAV and scoring.
- `lat.md/equipment-acquisition.md`, `lat.md/auctions.md` — buy/sell, used condition at mint, auction commission and lien release.
- `lat.md/fuel.md`, `lat.md/storage-logistics.md` — diesel pricing, bulk discounts, yard tank and refuelling.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — exposed machine and calibration tools, schemas and aliases.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — machine state, out-of-service and persistence.
- `lat.md/observe.md`, `lat.md/tick.md` — status disclosure and nightly settlement.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete sprayer operating year is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season through tool calls with the goal of acquiring and running a self-propelled sprayer profitably for timely, legal crop-protection passes. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. The agent orders early against the 35-day lead at 14,000,000¢ new, 7,350,000¢ used (minted at condition 58 and 2000 engine hours) or 315,000¢ lease, keeps the 180-day calibration current so chemical is not wasted or drifted, pairs a certified applicator, watches wind and trafficability before a pass, keeps the 400 L tank topped from the 2000 L yard tank, services every 100 engine-hours or 500 km, lays it up for winter, and sells or auctions it without leaking NAV. The sprayer is machine capacity, not an operator, a household or a management simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the self-propelled sprayer

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these sprayer-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The catalog ID is `sprayer_self_propelled`, display name `Self-propelled sprayer`, a sprayer of tier T3. Verify `parseEquipmentCatalog` loads it, `EQUIPMENT_OPERATIONS` lists both `spray` and `transport_machine`, `validateMachine` admits it, and `get_machinery_status` exposes condition and hours. Trace `buy_machine` at 14,000,000¢ new, 7,350,000¢ used and 315,000¢ lease with a 35-day lead, confirm the lead delays availability and cannot be bypassed, and confirm a used unit is minted at condition 58 / 2000 engine hours. Check cash, inventory and NAV post once.

2. **Work enabled and compatibility (power, mount, crop scope, headers/options).** The machine carries `spray` and `transport_machine`. Verify `checkMachineConfigure` binds it only to spray-capable work and that a spray work order requires the operator certification gates (`sprayer_applicator` plus `wps_handler`) before it binds. Check that a spray pass actually changes crop_protection state, that label/PHI/REI and bee-hazard conditions are consumed rather than ignored, and that a spray order with no qualified applicator queues with an actionable path.

3. **Best and worst field conditions (trafficability, mud, frost, wear, fuel).** Best is a dry, trafficable field in low wind with a current calibration; worst is mud with water fraction ≥0.85 (wear ×2.5), frozen ground below 2 °C (×1.6), a forced untrafficable field (×1.5), or high wind that creates drift. Verify `applyMachineWear` computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` with cold-season `wearFactor` 2 versus warm 0.5, that `machineGrounded`/`GROUNDED_CONDITION` stops impossible work, and that `machineFuelBurnL` debits 12 L/h against the 400 L tank.

4. **Settings and calibration: best and worst.** Best is a sprayer calibrated every 180 days; worst is an overdue unit, which must cause `sprayerOverapplyPct` over-application and `overlapWastePct` waste posted to crop_protection plus a `SPRAYER_UNCALIBRATED` drift notice. Verify `calibrate_equipment` with `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` (sprayer 180 days) resets the clock, that `applyCalibrationConsequences` runs at Night and reaches real chemical and crop state, and that the notice is not a dead string with no caller.

5. **Operation, capacity, buffers and refuelling.** The sprayer burns 12 L/h from a 400 L tank. Verify `refuel` draws from the 2000 L yard tank with a 5 L reserve, that `dieselQuoteCentsPerL` applies 120¢/L plus 15¢/L delivery, bulk 2% at 500 L and 5% at 1000 L, and elevator +20¢/L where relevant. Check a mid-pass fuel or chemical outage gates work with an actionable refuel path, and that litres and cents are integers with no caller-controlled price.

6. **Wear, service and breakdown.** Verify `machineHoursUntilService` triggers at 100 engine-hours or 500 km, `machineMaintenanceCostCents` charges 2% of value plus 12000¢, and `breakdownHazard = min(.25, .01 + .15 × ((100 − condition)/100) × min(1, hours/10))` is capped at .6 under neglect or cold. A breakdown must set `outOfService` with readiness in 2 days (5 if condition <20) and pause bound spray work orders — a missed window has crop consequences — with `schedule_maintenance` as the actionable recovery.

7. **Repair and parts.** Verify `repair_machine` quotes through `repairQuoteCents` and `repairNetNavCents`, with downtime of 2 or 4 days plus a parts delay of 0 in stock / 5 at peak / 2 otherwise, −1 express and −1 yard, floored at 1 day. Check express costs 1.5×, yard repair costs half the cash quote and needs a spare-parts lot plus a worker of skill ≥0.5 for 4 crew-hours, and that NAV debits the true cost once.

8. **Winter lay-up and cold start.** Verify `lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` of 8500¢ and `applyMachineLayUp` is invoked by the machinery system at Night, including draining and protecting the spray system. A cold start with summer diesel in a freeze must carry `coldStartFailureRisk` 0.25, and `machineColdExposureLossPct` may take up to 8% per night for at most 6 exposures a year; confirm these consume persisted state rather than only a notice.

9. **Interaction with the enterprise it serves.** The sprayer is the capacity behind crop protection; its calibration failures post to `crop_protection` and its uncalibrated state publishes a drift notice. Verify buildObservation and work-order binding make that state visible, that `hire_contractor` is a genuine fallback when it is out of service, and that a blocked spray pass fails safe rather than applying chemical for free when the machine or applicator is unavailable.

10. **Resale, auction and NAV value.** Trace `sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents` and `auctionSettlement`. Auction must net 3% commission plus 15000¢ transport, depreciate roughly 4%/yr to a floor of 0.4, apply ±10% noise, charge 7500¢ to relist and honour the lien-release gate. Confirm cash, receivable and NAV post once and no buyer can supply a price.

11. **Failure modes and recovery.** Enumerate breakdown, empty tank, overdue calibration with `SPRAYER_UNCALIBRATED`, uncertified applicator, drift or bee-hazard rejection, grounded field, cold-start refusal, missing parts and lien-blocked sale. Verify each rejection code is specific, non-destructive and leaves an actionable next tool (`refuel`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, certification, lien release); verify a rejected spray order rolls back without consuming chemical, hours, cash or inventory and cannot crash the harness.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through purchase or lease, fuel at the quoted rates, chemical waste from over-application and overlap, maintenance, repair, lay-up and sale or auction, then through receivables and NAV. Repeat a second season to prove hours, condition and the 180-day calibration clock persist, and prove guard paths fail safely (mud, frost, wind, empty tank, overdue calibration, uncertified spray, breakdown). Verify `assertStateInvariants` and `scoreFarmRun` include the asset and its costs; report technical support and economic viability separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `catalog/equipment.ts#parseEquipmentCatalog`, `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `catalog/equipment.ts#validateMachine` — that `sprayer_self_propelled` loads once, exposes `spray` and `transport_machine` and is a valid T3 sprayer.
- `engine/machinery.ts#applyMachineWear`, `engine/machinery.ts#weatherWearMultiplier`, `engine/machinery.ts#breakdownHazard`, `engine/machinery.ts#machineGrounded`, `engine/machinery.ts#GROUNDED_CONDITION`, `engine/machinery.ts#machineFuelBurnL`, `engine/machinery.ts#machineHoursUntilService`, `engine/machinery.ts#machineMaintenanceCostCents` — that wear, grounding, fuel, service and breakdown use the exact mechanics.
- `engine/calibration.ts#CALIBRATION_KINDS`, `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS`, `engine/calibration.ts#sprayerOverapplyPct`, `engine/calibration.ts#overlapWastePct`, `engine/machinery-system.ts#applyCalibrationConsequences` — that the 180-day sprayer interval, over-application, overlap and the uncalibrated drift notice are live and posted to crop_protection.
- `engine/equipment-acquisition.ts#buyMachine`, `engine/equipment-acquisition.ts#leaseMachineCostCents`, `engine/equipment-acquisition.ts#sellMachine` — that the three prices, 35-day lead and used mint condition are enforced by the handler.
- `engine/machinery.ts#repairDowntimeDays`, `engine/machinery.ts#repairQuoteCents`, `engine/machinery.ts#repairNetNavCents`, `engine/machinery.ts#resaleValueAtCondition`, `engine/machinery.ts#realisticResaleValueCents`, `engine/machinery.ts#auctionRealisedGrossCents`, `engine/machinery.ts#auctionSettlement` — that repair and sale economics are persisted and caller-proof.
- `engine/machinery.ts#checkMachineConfigure`, `engine/machinery.ts#coldStartFailureRisk`, `engine/machinery.ts#machineColdExposureLossPct` — that configuration, cold starts and exposure gates are live.
- `engine/machinery-system.ts#createMachinerySystem`, `engine/machinery-system.ts#applyMachineLayUp`, `engine/machinery-system.ts#runScheduledMaintenance`, `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` — that lay-up and scheduled service run at Night.
- `engine/fuel-pricing.ts#dieselQuoteCentsPerL`, `tools/registry/machinery-logistics.ts#refuelToolEntry`, `tools/registry/machinery.ts#machineryToolEntries`, `tools/registry/machinery-repair.ts#repairToolEntries` — that refuel, status and repair tools are exposed once with complete schemas.
- `engine/observe.ts#buildObservation`, `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` — that sprayer state, calibration consequences and NAV survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the self-propelled sprayer and the systems that make its work real. Audit crops, operators, chemicals and contractors only where a sprayer action directly depends on them (a certification gate, a calibration consequence, a drift notice, a fallback). Sprayer-applicator and WPS-handler certifications are capacity gates here, not an operator-management simulation. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/self-propelled-sprayer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.
