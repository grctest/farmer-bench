# Prompt: The milking parlor (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `milking_parlor` machine ("Milking parlor (6-stall)")**. This is not a dairy enterprise, a herd-health strategy, a milk-marketing persona, or a whole-farm season. The question is whether this **one construct-capable specialist asset** is simulated end to end: its catalog identity, prices and 28-day lead, the way it is acquired or leased, the housing cap it imposes, the cows it can actually milk per day and per hour, the per-cow milk, SCC, components and sale-blocked state it produces, the mastitis and withdrawal rules it triggers, the yard and hygiene conditions under which milking works or fails, its settings, service, breakdown, repair, lay-up and cold start, its effect on saleable milk, its resale and auction value, and the recovery path when milking fails. Everything about this parlor that a benchmark farmer would need to reason about is in scope; a housing number, a mastitis rate or a withdrawal notice with no live consumer is not a loop and must be reported as such.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/machinery-labor.md` — machine catalog, specialist domains, construct work orders, hours, wear, service and operator capacity.
- `lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md` — how equipment IDs, operations and specialist roles load and validate.
- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md` — dairy housing, milkings per day, lactation, mastitis, SCC, components and withdrawal.
- `lat.md/finance.md`, `lat.md/state-model.md`, `lat.md/invariants.md` — purchase, lease, maintenance and persisted asset and milk state.
- `lat.md/scheduler.md`, `lat.md/season-workflows.md` — work-order binding, Night ticks, milking cadence and the four-phase/365-day clock.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — exposed tools, schemas, fallbacks and work-order variants.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete milking-parlor life cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of milking a dairy herd profitably and legally with one 6-stall parlor, verifying that every milking changes real per-cow and tank state. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. The agent reads herd size and stage, acquires the parlor within its 28-day lead, staffs and schedules 2–3 milkings a day within 2–3 hours per 40 cows, watches per-cow yield and SCC, handles mastitis and withdrawal with `saleBlocked` cows, cools and ships the milk, services and repairs the parlor, lays it up in winter and eventually sells or auctions it at true condition. It does not run the whole dairy, feed formulation, calf raising or employee management except where milking directly depends on cows, a tank, labour or a buyer.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the milking parlor

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these milking-parlor-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The catalog ID is `milking_parlor`, display name "Milking parlor (6-stall)", a specialist T1 `construct` asset. Verify `parseEquipmentCatalog` loads exactly one entry with 9,000,000¢ new, 4,500,000¢ used, 200,000¢ lease and a 28-day lead, that a used purchase arrives at condition 58 with 2,000 hours, and that `buyMachine`/lease debit cash once and activate the parlor only after the lead time. Check that specialist-domain gating admits a qualified agent and that a lease cannot mint a permanent free asset or duplicate the entry.

2. **Work enabled and compatibility.** Milk a cow only through a real work order: exactly one registry entry, correct domain and phase, exported schema accepting cow IDs, stall count, milking frequency and any alternative, and a dispatcher-normalized handler. Verify `checkMachineConfigure` binds the parlor, an operator of adequate skill and the target herd, that 6 stalls cap concurrent cows and that an over-capacity order queues or rejects with an actionable path rather than silently milking unbound cows. A housing cap that is only a catalog string is a finding.

3. **Best and worst conditions.** Best milking conditions are a clean, dry, level parlour floor, healthy cows at the right lactation stage and a working cooler; the worst are mud and ice at the entrance, dirty or injured cows, a broken vacuum system and extreme heat or cold stress. Verify `weatherWearMultiplier` applies mud ×2.5, frozen ×1.6 and forced ×1.5 when milking is forced through bad conditions, and that the agent can see herd health, weather and parlour state before committing so a forced milking is a chosen consequence rather than an invisible penalty.

4. **Settings, hygiene and calibration.** Cadence is 2–3 milkings/day consuming 2–3 h/day per 40 cows; verify the engine enforces the chosen cadence against mastitis risk of .004/day at 2× and .008/day at 3×, and that milking frequency is persisted rather than a caller label. Check whether `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` and `applyCalibrationConsequences` give the parlor any live calibration seam (published intervals are planter 365 d, sprayer 180 d, combine 365 d and tyres 365 d); if vacuum or liner settings are advertised but unwired, report the gap. Verify withdrawal gates are read from real treatment state so a treated cow's milk cannot be shipped early.

5. **Operation, capacity, buffers and scheduling.** Throughput is bounded by 6 stalls, 2–3 h/day per 40 cows and 2–3 milkings/day; verify the work order consumes operator-hours and cow-time, that 40+ cow herds require the published time rather than a free instant action, and that a bulk-tank buffer blocks milking when full. Check that `dailyMilkKg` per cow, milkLbDay, SCC and components are written to persisted cow state and that `dairyTankTick` receives the milk; a milking that changes only a counter is not effective.

6. **Wear, service and breakdown.** `applyMachineWear` must add min(5, hours × wearFactor × 0.1 × `weatherWearMultiplier`) per milking cycle with cold-season wearFactor 2 against 0.5 in mild conditions. Verify service is due at 100 engine-hours or 500 km through `machineHoursUntilService` and `runScheduledMaintenance` at 2% of value plus 12,000¢, that `breakdownHazard` is min(.25, .01 + .15 × ((100-condition)/100) × min(1, hours/10)) capped at 0.6, and that `machineWorkRateFactor` (1 at condition ≥70, 0.8–0.9 at 40–69, grounded below 40 via `machineGrounded`/`GROUNDED_CONDITION`) slows or stops real milking throughput.

7. **Repair and parts.** Verify `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` yield 2 or 4 days of downtime plus parts delay of 0 in stock, 5 at peak and 2 otherwise, express at 1.5× and yard repair at half cash only with skill ≥0.5 and 4 crew-hours. Check a rejected repair debits nothing, that no cow is milked while downtime is active, and that the quote and the condition change post once through the ledger.

8. **Winter lay-up and cold start.** Verify `applyMachineLayUp` charges 8,500¢ and persists an off-season state across the year boundary, that `coldStartFailureRisk` gives 0.25 failure when summer diesel is used in a freeze, and that `machineColdExposureLossPct` caps exposure loss at 8% per night and 6 nights per year. Check that a failed cold start has an actionable recovery rather than a notice, and that frozen water lines or icy approaches are enforced before a winter milking is allowed to run.

9. **Interaction with the dairy enterprise it serves.** Prove the parlor-to-milk loop exists rather than being a record-only step: trace a timed milking from work order through `dailyMilkKg` and per-cow milkLbDay/SCC/components into `dairyTankTick` and saleable milk. Verify mastitis accrues at .004/day at 2 milkings and .008/day at 3, that an affected cow's SCC and components change, that withdrawal and `saleBlocked` exclude her milk from sale, and that a parlor at condition 60 produces materially less saleable milk than one at 90. A milking record that leaves cow and tank state untouched is a core-loop finding.

10. **Resale, auction and NAV.** Verify `resaleValueAtCondition` prices the parlor from real condition and hours, and that `auctionRealisedGrossCents` applies 3% commission plus 15,000¢ transport, 4%/yr depreciation with a 0.4 floor, ±10% noise and a 7,500¢ relist on a failed sale. Check `scoreFarmRun` counts the asset and receivable in NAV, a lease return removes the asset and liability, and no sale posts twice across a tick or year boundary.

11. **Failure modes and recovery.** Enumerate over-capacity milking, full tank, missing operator, grounded or broken parlor, mastitis and withdrawal holds, failed cold start, rejected repair and failed auction. Check each rejection code is specific and non-destructive, that `buildObservation` discloses the next enabling tool, that a retry rebinds cow, labour and tank without double-posting milk or cash, and that no failed milking becomes saleable milk.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through purchase or lease, maintenance, repairs, lay-up and any discarded milk against shipped milk receipts and ending NAV. Repeat a second year to prove condition, mastitis history and withdrawal state persist, then drive guard paths and confirm `assertStateInvariants`, `postLedgerEntry` and `runTick` hold. Report technical support and economic viability separately; one seed or a generic dairy margin does not prove this parlor profitable.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` — that `milking_parlor` resolves once as a specialist T1 `construct` asset with 9,000,000¢/4,500,000¢/200,000¢ and a 28-day lead.
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` — that acquisition, leasing and activation are exposed, idempotent and cash-accurate.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `src/farmbench/engine/machinery.ts#machineWorkRateFactor`, `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION`, `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `src/farmbench/engine/machinery.ts#checkMachineConfigure` — that wear, conditions, throughput, grounding and service are live.
- `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` — that breakdown and repair charge and stop real milking.
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`, `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` — scheduler hooks and any genuine parlor calibration seam.
- `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `src/farmbench/engine/observe.ts#buildObservation` — the milking-to-milk loop, the tank buffer and the withdrawal/saleBlocked disclosures.
- `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`, `src/farmbench/tools/registry/machinery-configure.ts#configureToolEntries` — disposal truth and configuration surface.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — persistence and settlement of the parlor, its milking, milk and cash.

## 5. Scope guardrails

Keep scope focused on the milking parlor and the systems that make it work. Do not audit the whole dairy, feed formulation, calf raising, the bulk tank as a separate asset, milk marketing channels or other machines except where a parlor action directly depends on them (cows, labour, a tank, a buyer). Hired labour and contractors are capacity inputs here, not management simulations. Do not treat the farmer's home life, family or succession as in scope. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/milking-parlor/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` are newly exported cold-start/cold-wear authorities; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is now a provider-visible tool with explicit non-destructive lay-up codes. `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` is an exported herd-tank temperature authority.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/dairy-operations.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional Night pass in every ruleset.
- parlor-cow, dairy-obs, no-calibration-seam and odom-drift are resolved: milkedCowIds are filtered through checkAnimalSaleAllowed and status publishes parlor/liner/vacuum/tank fields.
Remaining caveat: MK-02 (no consolidated parlour-crew observation) remains Medium; no runtime probe was performed.
