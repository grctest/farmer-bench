# Prompt: The combine (used class 7) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `combine_class7` machine "Combine (used class 7)"**. This is not a machinery strategy, a whole-farm season, a harvest strategy, or a contractor-hire simulation. The question is whether this **one machine** is simulated end to end: its catalog identity and combine tier T1, its purchase/used/lease prices and 14-day lead time, its starting-fleet condition 60, 4100 engine hours and 5,500,000¢ resale, its `harvest`/`unload_grain`/`transport_machine` capabilities and matched headers, the concave/fan/speed windows and rotor loss that govern grain quality, the ground and weather that grind it down, its 32 L/h burn and 500 L tank, the wear/service/breakdown clock, parts and repair downtime, winter lay-up and cold starts, the grain-handling and storage chain it feeds, its resale/auction/NAV path, its failure modes and recovery, and its profit, invariants and repeatability. Everything about the class-7 combine that a benchmark farmer would need to reason about is in scope; everything that is not the combine is out of scope except where a combine action directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — machine catalog, combine tier, engine hours, wear and service intervals.
- `lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/catalog-loaders.md` — `combine_class7` load, `EQUIPMENT_OPERATIONS` and `validateMachine`.
- `lat.md/harvest.md`, `lat.md/crop-operations.md` — header matching, concave/fan/speed windows, rotor loss and cracked grain.
- `lat.md/grain-handling.md`, `lat.md/storage-logistics.md` — grain tank, unload, wet holding and storage capacity.
- `lat.md/weather.md`, `lat.md/land-water.md` — trafficability, mud water fraction, frost and cold-season wear multiplication.
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — purchase, lease, maintenance, resale, NAV and scoring.
- `lat.md/equipment-acquisition.md`, `lat.md/auctions.md` — buy/sell, used condition at mint, auction commission and lien release.
- `lat.md/fuel.md`, `lat.md/drying.md` — diesel pricing, bulk discounts, yard tank, dryer capacity and heat damage.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — exposed machine, configure and calibration tools.
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — machine state, out-of-service and persistence.
- `lat.md/observe.md`, `lat.md/tick.md` — status disclosure and nightly settlement.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete class-7-combine harvest year is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season through tool calls with the goal of running a used class-7 combine profitably through harvest and grain unload. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. The agent starts with the combine at condition 60 and 4100 engine hours, can buy it at 9,500,000¢ new, 4,987,500¢ used or 213,750¢ lease on a 14-day lead, and must match a header, calibrate to clear the 2% base rotor loss, hold concave 4–20 mm, fan 600–1200 rpm and speed ≤8 kph, keep the 500 L tank topped from the yard supply, service every 100 engine-hours or 500 km, lay it up for winter, and resell at the published 5,500,000¢ condition value without leaking NAV. The combine is machine capacity, not an operator, a household or a management simulation.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the combine (used class 7)

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these class-7-combine-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The catalog ID is `combine_class7`, display name `Combine (used class 7)`, a combine of tier T1. Verify `parseEquipmentCatalog` loads it, `EQUIPMENT_OPERATIONS` lists `harvest`, `unload_grain` and `transport_machine`, `validateMachine` admits it, and `get_machinery_status` shows condition 60 / 4100 hours / 350 bu tank. Trace `buy_machine` at 9,500,000¢ new, 4,987,500¢ used and 213,750¢ lease with a 14-day lead, confirm a used unit is minted at condition 58 / 2000 engine hours (distinct from the starting instance), and confirm the 5,500,000¢ starting resale value is consumed by NAV rather than hard-coded in a notice.

2. **Work enabled and compatibility (power, mount, crop scope, headers/options).** The combine carries `harvest`, `unload_grain` and `transport_machine` with a 350 bu grain tank. Verify `checkMachineConfigure` and `headerCoversCrop` accept only a header whose crop scope covers the target (corn/corn_early/sorghum/sunflower etc.), that a mismatched header yields the 18% `headerMismatchOutcome` loss rather than silently harvesting, and that header switching costs 1 h with 8 kph switch travel. Check a matched header actually produces persisted grain inventory through `harvestToInventory`.

3. **Best and worst field conditions (trafficability, mud, frost, wear, fuel).** Best is a dry, trafficable field inside the 500 L tank radius; worst is mud with water fraction ≥0.85 (wear ×2.5), frozen ground below 2 °C (×1.6), or a forced untrafficable field (×1.5). Verify `applyMachineWear` computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` with cold-season `wearFactor` 2 versus warm 0.5, that `machineGrounded`/`GROUNDED_CONDITION` stops impossible work, and that `machineFuelBurnL` debits 32 L/h against the tank. Check a rock ingestion causes 25,000¢ damage plus two downtime days.

4. **Settings and calibration: best and worst.** Best is a combine calibrated to clear the 2% base rotor loss with concave 4–20 mm, fan 600–1200 rpm and speed ≤8 kph; worst is an out-of-window setting or a stale 365-day combine calibration. Verify `COMBINE_SETTING_WINDOWS`, `combineRotorLossPct` (+1 pt per out-of-window setting, +1.5 pt per kph over 8 capped at 12%) and `crackedGrainDockPct` (capped at 4%) are consumed by `applyCombineLoss` at settlement, that `calibrate_equipment` with `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` clears the base loss, and that a too-fast pass visibly lowers the graded bushels.

5. **Operation, capacity, buffers and refuelling.** The combine burns 32 L/h from a 500 L tank and holds 350 bu before unloading. Verify `refuel` draws from the 2000 L yard tank with a 5 L reserve, that `dieselQuoteCentsPerL` applies 120¢/L plus 15¢/L delivery, bulk 2% at 500 L and 5% at 1000 L, and elevator +20¢/L where relevant. Check a grain-tank-full or fuel-outage gates the pass with an actionable `unload_grain`/`refuel` path, and that bushels and cents are integers with no caller-controlled price.

6. **Wear, service and breakdown.** Verify `machineHoursUntilService` triggers at 100 engine-hours or 500 km, `machineMaintenanceCostCents` charges 2% of value plus 12000¢, and `breakdownHazard = min(.25, .01 + .15 × ((100 − condition)/100) × min(1, hours/10))` is capped at .6 under neglect or cold. A breakdown during harvest must set `outOfService` with readiness in 2 days (5 if condition <20) and pause bound work orders, with `schedule_maintenance` as the actionable recovery.

7. **Repair and parts.** Verify `repair_machine` quotes through `repairQuoteCents` and `repairNetNavCents`, with downtime of 2 or 4 days plus a parts delay of 0 in stock / 5 at peak / 2 otherwise, −1 express and −1 yard, floored at 1 day. Check express costs 1.5×, yard repair costs half the cash quote and needs a spare-parts lot plus a worker of skill ≥0.5 for 4 crew-hours, and that NAV debits the true cost once.

8. **Winter lay-up and cold start.** Verify `lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` of 8500¢ and `applyMachineLayUp` is invoked by the machinery system at Night. A cold start with summer diesel in a freeze must carry `coldStartFailureRisk` 0.25, and `machineColdExposureLossPct` may take up to 8% per night for at most 6 exposures a year; confirm these consume persisted state rather than only a notice.

9. **Interaction with storage/handling or the enterprise it serves.** The combine feeds the grain-handling and storage chain: `unload_grain` moves bushels to a truck or bin. Verify `storageCapacityAvailable` gates a full bin and `loadGrainHandlingCatalog` resolves the receiving asset, that `safeStorageMoisture` and wet-holding clocks start at harvest, and that `hire_contractor` is a genuine custom-combine fallback when this unit is out of service. Grain must not appear from a combine job that never ran.

10. **Resale, auction and NAV value.** Trace `sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents` and `auctionSettlement`. Auction must net 3% commission plus 15000¢ transport, depreciate roughly 4%/yr to a floor of 0.4, apply ±10% noise, charge 7500¢ to relist and honour the lien-release gate. Confirm the starting 5,500,000¢ value, cash, receivable and NAV post once and no buyer can supply a price.

11. **Failure modes and recovery.** Enumerate breakdown, empty tank, full grain tank, mismatched header, out-of-window settings, overdue calibration, rock ingestion, muddy or frozen field, cold-start refusal, missing parts and lien-blocked sale. Verify each rejection code is specific, non-destructive and leaves an actionable next tool (`refuel`, `unload_grain`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, lien release); verify a rejected harvest rolls back without minting a lot or consuming hours, cash or inventory and cannot crash the harness.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through purchase or lease, fuel at the quoted rates, rotor and cracked-grain losses, rock damage, maintenance, repair, lay-up and sale or auction, then through graded bushels, receivables and NAV. Repeat a second season to prove hours, condition and the 365-day calibration clock persist, and prove guard paths fail safely (mud, frost, bad settings, empty tank, breakdown, cold start). Verify `assertStateInvariants` and `scoreFarmRun` include the asset and its losses; report technical support and economic viability separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `catalog/equipment.ts#parseEquipmentCatalog`, `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `catalog/equipment.ts#validateMachine`, `catalog/grain-handling.ts#loadGrainHandlingCatalog` — that `combine_class7` loads once with `harvest`/`unload_grain`/`transport_machine` and resolves its receiving assets.
- `engine/machinery.ts#checkMachineConfigure`, `engine/machinery.ts#headerCoversCrop`, `engine/machinery.ts#COMBINE_SETTING_WINDOWS`, `engine/machinery.ts#combineRotorLossPct`, `engine/machinery.ts#crackedGrainDockPct`, `engine/machinery-system.ts#applyCombineLoss` — that header scope, concave/fan/speed windows and loss math reach graded bushels.
- `engine/machinery.ts#applyMachineWear`, `engine/machinery.ts#weatherWearMultiplier`, `engine/machinery.ts#breakdownHazard`, `engine/machinery.ts#machineGrounded`, `engine/machinery.ts#GROUNDED_CONDITION`, `engine/machinery.ts#machineFuelBurnL`, `engine/machinery.ts#machineHoursUntilService`, `engine/machinery.ts#machineMaintenanceCostCents` — that wear, grounding, fuel, service and breakdown use the exact mechanics.
- `engine/calibration.ts#CALIBRATION_KINDS`, `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS`, `engine/machinery-system.ts#applyCalibrationConsequences` — that the 365-day combine interval clears the 2% base rotor loss and is not a dead notice.
- `engine/equipment-acquisition.ts#buyMachine`, `engine/equipment-acquisition.ts#leaseMachineCostCents`, `engine/equipment-acquisition.ts#sellMachine` — that the three prices, 14-day lead, used mint condition and starting fleet values are enforced by the handler.
- `engine/machinery.ts#repairDowntimeDays`, `engine/machinery.ts#repairQuoteCents`, `engine/machinery.ts#repairNetNavCents`, `engine/machinery.ts#resaleValueAtCondition`, `engine/machinery.ts#realisticResaleValueCents`, `engine/machinery.ts#auctionRealisedGrossCents`, `engine/machinery.ts#auctionSettlement` — that repair and sale economics are persisted and caller-proof.
- `engine/drying.ts#safeStorageMoisture`, `engine/storage-logistics.ts#storageCapacityAvailable`, `engine/fuel-pricing.ts#dieselQuoteCentsPerL`, `tools/registry/machinery-logistics.ts#refuelToolEntry`, `tools/registry/machinery.ts#machineryToolEntries` — that unload, storage, refuel and status tools are exposed once with complete schemas.
- `engine/observe.ts#buildObservation`, `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` — that combine state, losses and NAV survive the tick and year boundary.

## 5. Scope guardrails

Keep scope focused on the class-7 combine and the systems that make its harvest real. Audit headers, crops, trucks, bins and contractors only where a combine action directly depends on them (a crop-scope gate, a grain tank, a wet-holding clock, a custom-hire fallback). Hired custom harvest is capacity here, not a contractor-management simulation. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/combine-class7/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.
