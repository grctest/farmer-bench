# Prompt: The greenhouse manager (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `greenhouse` protected-cultivation seam ("Greenhouse")**. This is not a whole-farm season, a nursery business plan, a field-crop strategy, or a generic building policy. The question is whether this **one greenhouse** is simulated end to end: the fact that it is a field seam (`field.greenhouseClimate`) and not a structure asset, the `manage_greenhouse` tool surface and `greenhouseToolEntries`, the `enableGreenhouseClimate`/`setGreenhouseClimate` setpoints, the night advance and the disease factor, scouting and beneficial releases as real IPM actions, the climate/energy/water cost of high-value transplants, the separate protected-cultivation structures, storm and flood exposure, the postharvest and direct sale channels, what happens when climate or disease fails, how the separate structures are valued and disposed of, and whether a second greenhouse cycle is repeatable and profitable. Everything about this greenhouse that a benchmark farmer would need to reason about is in scope; everything that is not the greenhouse is out of scope except where it directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/crops.md#Greenhouse climate and IPM`, `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` — the field seam, climate state, night advance, disease, IPM and protected structures.
- `lat.md/crops.md`, `lat.md/crop-operations.md` — transplants, high-value crops and their grade and harvest.
- `lat.md/weather.md` — ambient temperature, solar, cold and storm that drive heating load and climate failure.
- `lat.md/land-water.md`, `lat.md/finance.md` — irrigation, energy, fuel, labour and the cost of controlled environment.
- `lat.md/land-water.md#Farm utilities` — protected-cultivation structures, condition, storm damage and resale.
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md` — postharvest and direct channels for high-value greenhouse produce.
- `lat.md/scheduler.md`, `lat.md/machinery-labor.md` — greenhouse chores, scouting and beneficial-release work orders.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — exposed greenhouse tools, schemas, fallbacks and work-order variants.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete transplant-to-direct-sale greenhouse cycle is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of producing high-value transplants and produce profitably from one greenhouse. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. The agent enables a climate on a field seam with `enableGreenhouseClimate`, sets temperature/humidity/ventilation setpoints with `setGreenhouseClimate`, scouts with `scoutGreenhouse`, releases beneficials with `releaseGreenhouseBeneficials`, advances each night with `advanceGreenhouseNight`, keeps `greenhouseDiseaseFactor` low, budgets energy and water, moves transplants to the field or sells through postharvest and direct channels, and treats any separate protected-cultivation structures as distinct assets with their own condition and resale. It does not run a dairy, a grain elevator or a field-combine strategy except where the greenhouse output directly feeds a sale.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a transplant or beneficial-release window falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the greenhouse

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes greenhouse profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these greenhouse-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The greenhouse is a field seam carried on `field.greenhouseClimate`, not a structure asset; separate protected-cultivation structures live in their own asset model. Verify `enableGreenhouseClimate` is the reachable way to instantiate the seam, that `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` exposes the manage actions exactly once in the correct domain with provider-visible schemas, and that there is no shadow registration that presents the seam as a buyable machine. Check that enabling the climate writes real persisted state, that a second enable cannot mint a duplicate seam or reset a running crop, and that protected-cultivation structures resolve to distinct IDs.

2. **Capability and compatibility.** The seam supports climate control, scouting and IPM; the protected-cultivation assets support physical shelter. Verify `setGreenhouseClimate` only accepts setpoints the seam supports, that `releaseGreenhouseBeneficials` only releases species valid for an active crop, and that a crop cannot be grown in a climate-less field under the greenhouse label. Check the tool schemas admit every action the handler supports, that a caller cannot forge a climate state, and that `buildObservation` distinguishes the seam from a structure asset.

3. **Best and worst conditions.** Best is a stable warm, humid, ventilated climate with adequate light and CO2 and a low `greenhouseDiseaseFactor`; worst is a cold night, a heat spike, sustained high humidity, a stuck vent or an unchecked pest outbreak. Verify `greenhouseDiseaseFactor` rises from persisted humidity/temperature/wetness and actually reduces yield or quality, that `advanceGreenhouseNight` applies overnight temperature and disease progression, and that `buildObservation` publishes setpoints, current climate, disease pressure and the next enabling tool before the crop is lost.

4. **Settings and calibration.** Setpoints are the core control: temperature, humidity, ventilation, irrigation and lighting/energy. Verify `setGreenhouseClimate` writes to `field.greenhouseClimate` and that the stored values, not a caller label, drive `advanceGreenhouseNight` and `greenhouseDiseaseFactor`. Check that out-of-range or missing setpoints fail safely, that the agent can observe the current settings and their cost, and that a caller cannot declare a perfect climate while paying nothing for energy.

5. **Operation and capacity.** Bench space, transplant numbers, energy, water and labour set greenhouse throughput. Verify scouting and beneficial releases bind work orders or owner hours and are idempotent, that each night advances every active crop without duplicating growth, and that energy and water consumption are debited through the ledger and `src/farmbench/engine/water-operations.ts#waterSystemStatus`. Check that a rejected action rolls back and that capacity limits refuse a transplant count the seam cannot hold.

6. **Wear, service and breakdown.** Heaters, vents, pumps and sensors can fail, turning a good setpoint into a bad climate. Verify a failure path removes the affected control from `setGreenhouseClimate`, that `advanceGreenhouseNight` then drives the climate off-target and `greenhouseDiseaseFactor` upward, and that `buildObservation` reports the fault with a specific code. Check that service is a reachable work order with cost and time and that a broken controller cannot still report ideal conditions.

7. **Repair and parts.** Restore failed climate equipment and protected structures through real repair. Verify `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` exposes the protected-cultivation structures with matching schemas, that repair restores condition and clears storm damage only at full condition, and that parts and labour post once. Check the availability predicate: a faulted greenhouse must be able to reach repair, the repair must be observable, and a second claim in the same tick cannot mint condition or erase a fault twice.

8. **Winter, cold and storm exposure.** Winter heating load and storms are the defining exposures. Verify cold nights raise energy use and that `advanceGreenhouseNight` can freeze a crop when heat fails, that `applyStructureWeatherDamage` and `protectAssetsFromFlood` reach separate protected-cultivation structures through live callers, and that a storm or flood is observable with a recoverable path (protect, repair, reheat). Check that a winter cycle is not silently treated as a summer cycle by the climate math.

9. **Interaction with crops, livestock and storage.** Greenhouse output is transplants and high-value produce. Verify `scoutGreenhouse` produces real pest/disease observations, `releaseGreenhouseBeneficials` changes the pest pressure persisted on the crop, and `greenhouseDiseaseFactor` reduces the grade or quantity at harvest. Check `storageCapacityAvailable` and `binEntryAllowed` gate any produce sent to storage, that transplants moved to a field become real field stands rather than duplicated lots, and that postharvest and direct channels pay the same graded truth rather than a callers' price.

10. **Resale, auction and NAV.** The climate seam is not an asset, but protected-cultivation structures are. Verify `resaleValueAtCondition` and `auctionRealisedGrossCents` are live callers for those structures, that the sale price comes from source truth, and that cash and NAV post once. Check that a storm-damaged structure is worth less, that disposal removes it from inventory while the field seam is cleared through a distinct climate-disable path, and that `scoreFarmRun` counts both correctly.

11. **Failure modes and recovery.** The distinct failures are a duplicate enable, an out-of-range setpoint, a climate controller fault, a disease outbreak, an invalid beneficial release, a flood-damaged structure and a double sale. Verify each has a specific non-destructive rejection code and a recovery path: disable/re-enable, correct the setpoint, repair, release the right beneficial, protect, re-list. Check `assertStateInvariants` prevents a climate seam from being sold as a structure, prevents double sale of a protected structure, and keeps crop and energy state consistent across a tick.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year through enabling and setpoint energy, water, scout and beneficial-release labour, disease losses, storm and flood damage, repair, structure resale and postharvest/direct sales. Repeat a second cycle to prove climate, disease and beneficial memory are durable, and prove guard paths fail safely (cold night, faulted controller, flood, invalid release). Use `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants` to confirm the seam, its crops and its receivables survive the next tick and the year boundary. Do not infer greenhouse profitability from the scripted reference or from one seed; report technical support and economic viability separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` — that the field seam is created from persisted state and that nightly climate progression is a live scheduler/Night caller.
- `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor` — that humidity/temperature/wetness drive a real yield or quality penalty rather than a cosmetic factor.
- `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` — that `manage_greenhouse`, setpoint, scout and beneficial-release actions are exposed exactly once with correct provider-visible schemas and no shadow registration.
- `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `src/farmbench/engine/drying.ts#binEntryAllowed` — that greenhouse produce sent to storage is gated rather than credited unconditionally.
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` — that storm/flood damage and protection reach separate protected-cultivation structures through live callers.
- `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` — that protected-structure repair is provider-visible with a matching schema and clears storm damage only at full condition.
- `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` — that protected structures resale/auction at condition-driven truth once and are removed from inventory.
- `src/farmbench/engine/water-operations.ts#waterSystemStatus` — that greenhouse irrigation draws from real persisted water and that a frozen or failed supply is observable.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that the climate seam, its crops, its energy ledger entries and its receivables survive the next tick and the year boundary.

## 5. Scope guardrails

Keep scope focused on the greenhouse seam and its protected-cultivation structures. Do not audit field-crop genetics, livestock nutrition, a grain elevator or a processing line except where greenhouse transplants or produce directly depend on them (a field stand, a buyer, a bin, a water source). Hired labour and contractors are capacity inputs here, not management simulations. The field-seam-versus-structure distinction and the live disease/IPM mechanics must be proved, not accepted as documentation. Do not treat the farmer's home life, family or succession as in scope. If a climate or IPM helper is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/equipment/greenhouse/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` and `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` are newly exported cold-start/cold-wear authorities; `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is now a provider-visible tool with explicit non-destructive lay-up codes. `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` is exported for protected-structure flood loss.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`
Resolved (verified in current source; do not re-report as open):
- COMMON-06 (recommendationId absent from the closed buy_machine schema) is resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it with the snake_case alias normalized.
- COMMON-08 (lay-up is a silent Night no-op) is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit NO_COVERED_STORAGE/SHED_FAILED codes and posts one 8,500 c ledger line.
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- F-EQ-02 (odometer live only in the realism ruleset) is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally on every phase in every ruleset.
- The dormant disease/IPM and disposal seams are resolved: `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` has a live Night caller and disableGreenhouseClimate clears the seam.
Remaining caveat: G2-02 degree-hour/cold-night disease term still differs from the published status factor; no runtime probe was performed.
