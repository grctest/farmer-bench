# Prompt: The barn-and-machine-shed manager (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `barn` / `machine_shed` fixed structures ("Barn / machine shed")**. This is not a whole-farm season, a livestock-housing strategy, a custom-hire persona, or a generic building policy. The question is whether these **two structures** are simulated end to end: their identity, square footage, condition and resale, the animal-housing capacity the barn provides and the 20-head loss when it fails, the equipment lay-up and winter protection the shed provides, the 40% storm-damage cap and 15% flood exposure, how damage reaches condition and stored machinery, what repair actually restores, what happens when a barn fails with livestock inside, resale and auction at real condition, and whether a second year of occupancy and lay-up is repeatable and profitable. Everything about this barn-and-shed pair that a benchmark farmer would need to reason about is in scope; everything that is not these structures is out of scope except where animals or machines directly depend on them.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/land-water.md#Farm utilities` — structure assets, square footage, condition, storm damage, flood exposure and failure.
- `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md` — animal housing capacity, stocking caps and the consequence of losing barn capacity.
- `lat.md/machinery-labor.md` — equipment lay-up, winter protection and machine condition while stored.
- `lat.md/weather.md` — storm, wind, hail, rain and flood events that damage structures and expose machinery.
- `lat.md/catalog.md`, `lat.md/catalog-loaders.md` — structure catalog loading, IDs and display names.
- `lat.md/scheduler.md` — construction, repair and lay-up work orders, owner hours and contractor binding.
- `lat.md/finance.md`, `lat.md/marketing-channels.md` — build cost, repair cost, insurance, resale, auction and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — exposed structure tools, schemas, fallbacks and work-order variants.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete year of housing livestock and laying up machines in these structures is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of keeping livestock housed and machinery protected profitably in one barn and one machine shed. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves these entities work. The agent starts with a 2000 sq_ft barn at condition 70 worth 2500000¢ resale and a 3000 sq_ft machine shed at condition 70 worth 2000000¢, uses the barn for animal housing capacity and the shed for equipment lay-up and winter protection, caps storm damage at 40%, limits flood exposure to 15%, repairs damage with `repair_structure` that clears storm damage only at full condition, and sells structures at their true condition. It does not run a greenhouse, a dairy processing line or a crop marketing strategy except where the structures directly house an animal or a machine.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a 40% storm-damage cap or a 15% flood-exposure step falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the barn and machine shed

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes structure profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these structure-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The barn is 2000 sq_ft at condition 70 with 2500000¢ resale; the machine shed is 3000 sq_ft at condition 70 with 2000000¢ resale. Verify `STRUCTURES` and `StructureState` resolve each as a distinct structure with persisted footprints, conditions and resale figures, that construction or acquisition debits cash and owner hours once, and that the two IDs are not aliases that collapse into one building. Check that a second build cannot mint an unpriced or duplicate structure and that the structures appear in `availableToolsForState` only when their prerequisites are met.

2. **Capability and compatibility.** The barn provides animal housing capacity; the machine shed provides covered equipment storage. Verify the barn's capacity gates livestock stocking and that `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` is a live consequence when it fails, not a dormant constant. Check that the machine shed accepts implements for lay-up and that a machine stored under cover weathers differently from one left outside. Check that a caller cannot house more head than the barn holds or store an implement that does not exist, and that each structure's role is observable in status tools.

3. **Best and worst conditions.** Best is a sound, dry, well-drained barn with adequate head capacity and a clean, level, enclosed shed; worst is a storm-torn roof, a flooded site, an overstocked barn, or machinery parked outside through a wet freeze. Verify `applyStructureWeatherDamage` and `protectAssetsFromFlood` reach both structures through live callers, that failed capacity actually removes 20 head of housing, and that `buildObservation` publishes condition, storm/flood exposure and the next enabling repair or protection tool before the loss. A building that weathers identically when sound and storm-broken has no real condition model.

4. **Settings and calibration.** Structure-relevant settings are the stocking cap, the lay-up configuration and the storm/flood protection posture. Verify the 40% storm-damage cap and 15% flood exposure are enforced in the damage math and cannot be exceeded by a caller-supplied value, that a lay-up action records which machines are inside the shed, and that protection measures change the persisted exposure rather than only a notice. Check the settings are observable and that an unconfigured building does not silently earn protected status.

5. **Operation and capacity.** Barn head capacity and shed square footage are real constraints on daily operation. Verify livestock placement refuses to exceed barn capacity, that equipment lay-up consumes shed space and is idempotent, and that a work order binding an operator or contractor hours is required and queued when busy. Check that putting a machine into lay-up removes it from field availability and that drawing it out restores availability without minting condition.

6. **Wear, service and breakdown.** Both structures age. Verify condition decays from use and weather, that `applyMachineWear` applies to machinery in use while a stored machine's condition is governed by its shelter, and that a structure reaching failure changes the services it provides. Check that `breakdownHazard` and `machineGrounded` still operate for equipment drawn out of a failed shed, that service actions are reachable with cost and time, and that a failed structure is observable with a specific code.

7. **Repair and parts.** `repair_structure` must restore condition and clear `stormDamagePct` only when condition reaches full. Verify `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` exposes the barn and shed with matching provider-visible schemas, that partial repairs reduce damage proportionally rather than granting a free full reset, and that parts and labour post to the ledger once. Check the availability predicate: a storm-broken barn must be able to reach repair, the repair must be observable, and a second claim in the same tick cannot mint condition or clear damage twice.

8. **Winter, cold and storm exposure.** Winter is the defining test of a machine shed, and storms/floods the defining test of a barn. Verify a storm raises `stormDamagePct` up to the 40% cap and a flood applies the 15% exposure through live callers, that `protectAssetsFromFlood` is a reachable mitigation, and that covered winter lay-up reduces machine condition loss compared with outside storage. Check that the event is observable and that the agent has a recoverable path (protect, repair, relocate machinery) before capacity or machines are lost.

9. **Interaction with crops, livestock and storage.** The barn's output is housing capacity; the shed's output is protected machinery. Verify a failed barn's 20-head capacity loss actually changes the herd's ability to be housed and any dependent production, that livestock cannot be left unhoused without a consequence, and that a machine stored in the shed can still be drawn out to harvest or haul grain. Check that the same structure cannot be simultaneously sold and used for housing, and that stored machinery cannot be counted twice in inventory.

10. **Resale, auction and NAV.** At condition 70 the barn resales for 2500000¢ and the shed for 2000000¢, but a real disposal prices actual condition and damage. Verify `resaleValueAtCondition` and `auctionRealisedGrossCents` are live callers of a sell action, that the price comes from source truth rather than a caller label, and that cash and NAV post once. Check that a storm-damaged or flooded structure is worth less than a sound one, that disposal removes the structure and any stored equipment, and that `scoreFarmRun` counts both assets and their clearances correctly.

11. **Failure modes and recovery.** The distinct failures are a storm-torn barn, a flooded shed, a 20-head capacity loss, an overstock attempt, a double repair claim, and a sale of an already-disposed structure. Verify each has a specific non-destructive rejection code and a recovery path: protect, repair, restock within capacity, re-list. Check `assertStateInvariants` prevents a failed barn from housing full capacity, prevents double sale, and keeps head counts and machine inventory conserved across a tick; a rejected operation must leave cash, condition and inventory unchanged.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through construction, stocking and lay-up labour, storm and flood damage, repair and protection, capacity loss, condition-driven resale and any insurance settlement. Repeat a second year to prove condition, storm memory and capacity failure are durable, and prove guard paths fail safely (overstock, storm, flood, broken structure). Use `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants` to confirm the structures, their housed head and stored machines, and their receivables survive the next tick and the year boundary. Do not infer structure profitability from the scripted reference or from one seed; report technical support and economic viability separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/scenario.ts#STRUCTURES`, `src/farmbench/engine/state/storage-state.ts#StructureState` — that `barn` (2000 sq_ft, condition 70, 2500000¢) and `machine_shed` (3000 sq_ft, condition 70, 2000000¢) resolve as distinct persisted assets.
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` — that storm damage is capped at 40%, flood exposure at 15%, and protection is a reachable mitigation with live callers.
- `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` — that `repair_structure` is provider-visible with a matching schema and clears `stormDamagePct` only at full condition.
- `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` — that barn and shed resale/auction pay condition-driven truth once and remove the assets from inventory.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#breakdownHazard`, `src/farmbench/engine/machinery.ts#machineGrounded` — that equipment in lay-up and drawn out of the shed follows real condition and availability rules.
- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` — that the implements a shed can store resolve to real catalog entries rather than caller-invented IDs.
- `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` — that a failed structure's consequence reaches stored contents where applicable, and that the barn's 20-head capacity loss is consumed by the livestock gate.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the structures, their capacity and stored machines, and their receivables survive the next tick and the year boundary.

## 5. Scope guardrails

Keep scope focused on the barn and machine shed and the systems that make them work. Do not audit animal genetics, crop marketing, greenhouse climate or a processing line except where the structures directly house a head of livestock or a piece of equipment. Hired labour and contractors are capacity inputs here, not management simulations. The 20-head capacity loss, the 40% storm cap and the 15% flood exposure must be proved as live mechanics, not accepted as documentation. Do not treat the farmer's home life, family or succession as in scope. If a structure helper is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/barn-and-machine-shed/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` are newly exported cold-start/cold-wear authorities; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is now a provider-visible tool with explicit non-destructive lay-up codes. `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR` is exported for structure flood loss.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/infrastructure-assets.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally on every phase in every ruleset.
- The dormant-constant and cold-path-shed claims are resolved: FAILED_BARN_CAPACITY_LOSS_HEAD has a live housing caller and `src/farmbench/engine/machinery-system.ts#layUpCoverActive` re-checks the shed.
Remaining caveat: BS-01 is still open at source: shelter credit is only partially rechecked, so a bare `laidUp` stamp can be spared without a live shed-condition check; no runtime probe was performed.
