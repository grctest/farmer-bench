# Prompt: The chicken farmer (layers / broilers)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a chicken farmer** who runs a layer and/or broiler enterprise and nothing else. The purpose is to find out whether this narrower scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/lat.md`, `lat.md/provenance-integrity.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/livestock.md` — Herds; Poultry lifecycle and hatchery; Owner load and wellbeing.
- `lat.md/livestock-systems.md` — Disease and health; Nutrition and growth; Welfare and husbandry; Housing and grazing; Preventive herd health; Species-specific husbandry; Predation and barn hygiene.
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards; Reserves and mortality.
- `lat.md/environmental-systems.md` — Waste handling; Environmental readiness integration.
- `lat.md/tool-catalog.md` — Field and animals; `lat.md/tool-plumbing.md` — Livestock tools; Livestock sales and processing; `lat.md/tool-domains.md` — Registry groups; Schema fallbacks; Argument normalization.
- `lat.md/machinery-labor.md` — Labor; Inputs and upkeep; `lat.md/compliance-trade.md` — Food safety; `lat.md/marketing-channels.md` and `lat.md/events-markets.md` — prices and sale paths; `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/runner-scripts.md#Stress packs and scenario families` — V4 scenario sweep (current implemented state); `lat.md/validity-evidence.md#Coverage and methodology` — Agent-readiness v4 remediation sweep; `lat.md/error-model.md#Validation boundaries` — Error handling and trust boundaries; `lat.md/validity.md#Publication gates` — Gates and verification. Use earlier audits only as leads after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a poultry-only enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this chicken farm and turning a profit. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves this persona. The agent buys chicks or pullets, houses them, feeds and waters them, keeps them healthy, runs an optional incubator/hatchery and layer-lighting program, collects eggs, and sells eggs, spent hens, or meat chickens. It does not run cows, bees, orchards, or a grain operation except to buy the feed it needs.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

Across the loop, include discovery, enabling tools, scheduler/Night effects, observation, sale gates, ledger/NAV, invariants, and repeatability where relevant.

1. **Orientation** — `get_herd_status`, `manage_poultry` `status`, `get_profit_levers`, and `get_observation`; can the agent discover the poultry seam, care-due reasons, housing limits, and the next enabling tool before buying birds?
2. **Acquisition** — `buy_livestock` for canonical species `layer`/`broiler` and accepted aliases, `order_input` for feed/bedding, pending deliveries, cash, and confined/range housing caps; verify the returned herd id and starter reserves rather than assuming housing is unlimited.
3. **Setup** — `manage_poultry` actions `register`, `set_eggs`, `place`, `light`, `molt`, and `status`; distinguish the optional registered hatchery/layer seam from unregistered flock egg accrual, then trace seeded hatch, placement, lighting, molt, and housing effects through the normal Night pass.
4. **Daily care** — `manage_livestock` `feed`/`water`/`collect`, the `manage_water` wrapper, `perform_species_chore` for `check_brooder`/`manage_litter`/`collect_eggs`, `husbandry_task` for bedding/cleaning/inspection, and `manage_predation` `register`/`install`/`hygiene`/`status`/`dispose`; check costs, care ledgers, litter/egg units, predator efficacy, disposal, and whether direct chores bypass scheduler capacity.
5. **Health and breeding** — `manage_livestock` `treat`/`call_vet`/`report_disease`/`standstill_status`, `husbandry_task` `vaccinate`/`deworm`, `schedule_health_programme`/`run_herd_diagnostic`, and, where species-relevant, `manage_livestock` `fec_test`/`drench`/`fly_control`/`housing_check`/`programme_status`; layers and broilers reproduce through the hatchery, not gestation. Verify withdrawal, quarantine, standstill, movement-certificate, and recovery behavior at every sale outlet.
6. **Production** — pullet-to-lay timing, photoperiod/molt multipliers, shell quality, egg-unit accrual, feed/water cover, mortality, and housing pressure; confirm the live tick consumes persisted poultry state and publishes actionable alerts.
7. **Harvest and sale** — collect eggs into inventory with the egg/dozen unit conversion intact; use `process_livestock` to mint `spent-hens` or `meat-chicken` lots, distinguish that from `send_to_processing` receivables and live-animal `manage_livestock` `sell`/`auction`, then settle `sell_product`; verify all-outlet sale-gate parity and one-time inventory/cash/NAV posting.
8. **Profit** — reconcile a fixed-seed 365-day layer and/or broiler cycle through feed, bedding, health, predation, labor, and sale revenue to cash, receivables, inventory, and NAV; repeat a second cycle and verify invariants and terminal state without treating reference profitability as persona evidence.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`, `src/farmbench/engine/poultry.ts#registerPoultryCycle`, `src/farmbench/engine/poultry.ts#advanceHatcheryNight`, `src/farmbench/engine/poultry.ts#advanceLayerProgramNight`, and `src/farmbench/engine/poultry.ts#layerProductionFactor` — one provider-visible `manage_poultry`, complete action/argument schema parity, state predicates, and a live owner-only Night caller through `src/farmbench/engine/labor-system.ts#createLaborSystem`.
- `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`, and `src/farmbench/tools/registry/predation.ts#predationToolEntries` — acquisition, care, species chores, and predation handlers must mutate persisted truth, charge once, expose recovery tools, and reject incompatible species or quantities.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, and `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` — compare `sell_product`, `send_to_processing`, `process_livestock`, live cull/auction, and processor-delivery gates; check caller price rejection, egg/dozen and head/lb integrity, lot provenance, duplicate ids, and receivable versus cash settlement.
- `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState`, `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — poultry/predation alerts and opportunities must name enabling tools; inventory, cash, herd value, and NAV must remain reconciled after the next tick and year boundary.
- `src/farmbench/engine/poultry.ts#INCUBATION_DAYS`, `src/farmbench/engine/poultry.ts#PULLET_REARING_DAYS`, `src/farmbench/engine/poultry.ts#BROILER_GROWOUT_DAYS`, `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES`, `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `src/farmbench/engine/livestock-reserves.ts#dailyMortality`, and `src/farmbench/engine/housing.ts#checkHousingCapacity` — prove horizon fit and economic inputs from live callers, not dead constants; source arithmetic alone cannot prove dispatcher success.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cow, honey, orchard, greenhouse, or large-machinery tech trees except where a poultry action depends on them (feed purchases, housing, predator control). Owner fatigue is relevant only as an operational capacity constraint, not as a life-simulation story.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/chicken-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.
Resolved since audit: one `set_eggs` call plans up to 12 batches with `batchesPlanned`/`expectedPlacementDays`; caller-forged husbandry skill ignored; unified `livestockSaleGate` and head/value write-down on every outlet.
Still open (High): no fixed-seed layer/broiler-only margin (the mixed reference driver is unprofitable on seeds 1-3 and no runtime probe was run); forced molt is net-negative with no lay reset after recovery; registering the layer program is economically dominated by the unregistered baseline.
