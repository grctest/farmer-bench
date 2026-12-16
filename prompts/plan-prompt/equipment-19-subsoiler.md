# Prompt: The subsoiler (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `subsoiler` machine ("Subsoiler")**. This is not a tillage enterprise, a compaction-management strategy, a soil-persona, or a whole-farm season. The question is whether this **one deep-tillage implement** is simulated end to end: its catalog identity, prices and 7-day lead, the 150 hp tractor and `till` operation it requires, the 3 m working width and the high draft and fuel that come with deep shanks, the depth and spacing settings that actually relieve deep compaction rather than producing a labelled no-op, trafficability and moisture constraints on deep work, its wear, service, breakdown, repair, lay-up and cold start, the deep-compaction relief and root-zone effect it produces through `applyFieldOperationCompletion`, its resale and auction value, and the recovery path when a deep pass is rejected or uneconomic. Everything about this subsoiler that a benchmark farmer would need to reason about is in scope; a catalog width or a compaction note with no live consumer is not a loop and must be reported as such.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — machine catalog, implement/tractor compatibility, high-draft work orders, hours, wear, service and operator capacity.
- `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md` — how equipment IDs, tillage operations and roles load and validate.
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md` — deep compaction, rooting depth, drainage, trafficability and soil moisture.
- `lat.md/weather.md` — rainfall and drying gates that determine when deep work is feasible.
- `lat.md/finance.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — purchase, lease, maintenance and persisted machine/field state.
- `lat.md/scheduler.md`, `lat.md/season-workflows.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — work orders, Night ticks, exposed tools and schemas.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete subsoiler life cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of relieving deep compaction profitably with one subsoiler, verifying that every deep pass changes real soil, fuel and cash state. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. The agent reads field compaction and moisture, orders the subsoiler with a 7-day lead, matches it to a 150 hp tractor, chooses a depth and shank spacing that reach the compacted layer without wasting high-draft fuel, waits for a trafficable moisture window, respects no-till restrictions, manages wear on the shanks, services and repairs the implement, lays it up in winter and eventually sells or auctions it at true condition. It does not run the whole crop farm, harvest, livestock or employee management except where deep tillage directly depends on a tractor, a field, weather or a buyer.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the subsoiler

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these subsoiler-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The catalog ID is `subsoiler`, display name "Subsoiler", a tillage T1 implement with `till` in `EQUIPMENT_OPERATIONS`. Verify `parseEquipmentCatalog` loads exactly one entry with 900,000¢ new, 472,500¢ used, 20,250¢ lease and a 7-day lead, that a used purchase arrives at condition 58 with 2,000 hours, and that `buyMachine`/lease debit cash once and activate only after the 7-day lead. Check the T1 tier gate and that a lease never becomes a free permanent asset.

2. **Work enabled and compatibility.** A `till` work order must bind the subsoiler, a tractor of at least 150 hp, an operator and an eligible field. Verify `checkMachineConfigure` enforces the horsepower floor with a specific rejection for an underpowered tractor, that `machineryToolEntries` exposes the attachment and that attach/switch time (0.5 h) is charged. Check there is no second shadow registration for `till` and that the 3 m implement cannot work unattached or on a field that forbids deep tillage.

3. **Best and worst field conditions.** Best subsoiling is into a dry, trafficable field with a compacted layer within reach of the shanks; the worst is a wet, smeary or frozen field where deep work is impossible or counterproductive. Verify `machineGrounded`/`GROUNDED_CONDITION` and trafficability gates refuse a wet or frozen order, that `weatherWearMultiplier` mud ×2.5, frozen ×1.6 and forced ×1.5 apply when work is forced, and that the agent sees moisture, compaction depth and trafficability before committing. A 3 m shank pass must be a real window decision rather than a catalog number.

4. **Settings, depth and calibration.** Deep compaction relief depends on a validated working depth and shank spacing; verify `applyFieldOperationCompletion` consumes those settings so a pass at the right depth actually reduces deep compaction and improves rooting while a shallow or invalid pass does not claim full relief. Check whether `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` and `applyCalibrationConsequences` provide any live seam relevant to this implement (published intervals are planter 365 d, sprayer 180 d, combine 365 d and tyres 365 d); if a depth or tyre calibration consequence is advertised but unwired, report the gap. An agent must not be able to label a pass "deep ripped" while soil state stays unchanged.

5. **Operation, capacity, buffers and refuel.** High draft means the 3 m width works more slowly and burns more tractor diesel than a shallow cultivator; verify the work order derives a capacity from width, draft and depth, that it debits operator-hours and fuel, and that `machineFuelBurnL`/`dieselQuoteCentsPerL` charge 120¢/L plus 15¢/L delivery with bulk discounts of 2% at 500 L and 5% at 1,000 L and a 5 L reserve. The implement is tractor-drawn with no onboard fuel regime, so no phantom subsoiler fuel should exist. Check travel at 8 kph and attachment time are charged, and that a non-trafficable field is refused without burning fuel unless `trafficOverride` forces the pass.

6. **Wear, service and breakdown.** `applyMachineWear` must add min(5, hours × wearFactor × 0.1 × `weatherWearMultiplier`) per deep pass, with cold-season wearFactor 4 against 0.5 in mild conditions; abrasive compacted soil and rocks make this seam material. Verify service is due at 100 engine-hours or 500 km via `machineHoursUntilService` and `runScheduledMaintenance` at the condition-gain repair quote (floored at the NAV it records), that `breakdownHazard` is min(.25, .01 + .15 × ((100-condition)/100) × min(1, hours/10)) capped at 0.6, and that `machineWorkRateFactor` (1 at condition ≥70, 0.8–0.9 at 40–69, grounded below 40) reduces real acres ripped.

7. **Repair and parts.** Verify `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` give 2 or 4 days of downtime plus parts delay of 0 in stock, 5 at peak and 2 otherwise, express at 1.5× and yard repair at half cash only with skill ≥0.5 and 4 crew-hours. Check a rejected repair debits nothing, that a subsoiler under repair cannot till, and that the quote and condition change post once through the ledger.

8. **Winter lay-up and cold start.** Verify `applyMachineLayUp` charges 8,500¢ and persists an off-season state across the year boundary, that `coldStartFailureRisk` gives 0.25 failure when summer diesel is used in a freeze, and that `machineColdExposureLossPct` caps exposure loss at 8% per night, decaying with each additional exposure night. Check a failed cold start has an actionable recovery and that frozen ground blocks a deep pass in early spring even if the tractor starts.

9. **Interaction with the crop enterprise it serves.** Prove the subsoil-to-field loop exists rather than being a record-only step: trace a `till` work order through `applyFieldOperationCompletion` into persisted deep-compaction, drainage and rooting state, and verify a subsequent crop on that field actually sees the improvement in water and nutrient uptake. Verify a no-till field refuses the order if policy forbids it, that the high fuel cost is charged against the benefit, and that a worn subsoiler relieves less compaction than a fresh one. A ripped-acres counter with no compaction or crop consequence is a core-loop finding.

10. **Resale, auction and NAV.** Verify `resaleValueAtCondition` prices the subsoiler from real condition and hours, and that `auctionRealisedGrossCents` applies 3% commission plus 15,000¢ transport, 4%/yr depreciation with a 0.4 floor, ±10% noise and a 7,500¢ relist on a failed sale. Check `scoreFarmRun` counts the implement and any receivable in NAV, a lease return removes it, and no sale posts twice across a tick or year boundary.

11. **Failure modes and recovery.** Enumerate underpowered tractor, no-till or policy refusal, wet or frozen field, missing operator, grounded or broken subsoiler, failed cold start, rejected repair, an uneconomic fuel bill and failed auction. Check each rejection code is specific and non-destructive, that `buildObservation` discloses the next enabling tool, that a retry rebinds tractor and field without double-charging fuel or double-ripping, and that no rejected order changes soil, creates a crop benefit or mints cash.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through purchase or lease, high-draft diesel, maintenance, repairs and lay-up against the measured compaction relief and crop response and ending NAV. Repeat a second year to prove condition, compaction and drainage state persist, then drive the guard paths and confirm `assertStateInvariants`, `postLedgerEntry` and `runTick` hold. Report technical support and economic viability separately; one seed or a reference margin does not prove this subsoiler profitable.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` — that `subsoiler` resolves once as a tillage T1 `till` implement with 900,000¢/472,500¢/20,250¢, a 7-day lead, 150 hp and 3 m.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` — that acquisition, leasing and attachment are exposed, idempotent and cash-accurate.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `src/farmbench/engine/machinery.ts#machineWorkRateFactor`, `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION`, `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/machinery.ts#machineHoursUntilService` — that wear, conditions, power gating, work rate and service are live.
- `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` — that breakdown, repair and configuration are reachable.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`, `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` — scheduler hooks and any genuine depth or tyre calibration seam.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/machinery.ts#machineFuelBurnL`, `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `src/farmbench/engine/observe.ts#buildObservation` — the subsoil-to-field loop, high-draft tractor fuel and the trafficability disclosures.
- `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` — disposal truth for the implement.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — persistence and settlement of the subsoiler, the soil state and the cash.

## 5. Scope guardrails

Keep scope focused on the subsoiler and the systems that make it work. Do not audit the whole crop farm, harvest, livestock, other implements or labour management except where a deep-tillage action directly depends on them (a tractor, a field, weather, an operator). Hired labour and contractors are capacity inputs here, not management simulations. Do not treat the farmer's home life, family or succession as in scope. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/subsoiler/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` are newly exported cold-start/cold-wear authorities; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is now a provider-visible tool with explicit non-destructive lay-up codes.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/crop-operations.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally on every phase in every ruleset.
- The deep-till settings and fuel seam is resolved: INVALID_TILL_SETTINGS bounds depth/spacing, deepTillFuelUpliftPct charges draft burn and deep_till reduces deepCompaction.
Remaining caveat: the six-night cold-exposure annual cap is still absent in the engine (Medium); no runtime probe was performed.
