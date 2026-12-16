# Prompt: The cow farmer (dairy / beef cattle only)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a cattle-only farmer**. This agent runs dairy and/or beef cow-calf/feedlot production and buys the forage/feed it needs, but does not run a crop-for-sale, poultry, or apiary enterprise. The purpose is to find out whether this narrower scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/livestock.md` — Herds; Detail levels; Dairy and processing; Owner workload and worker health.
- `lat.md/livestock-systems.md` — Genetics and breeding; Disease and health; Nutrition and growth; Welfare and husbandry; Housing and grazing; Movement, processing, and reportables; Routine procedures; Preventive herd health; Advanced reproduction; Herd-work days.
- `lat.md/nutrient-herd-detail.md` — Cohort and animal limits; Body condition and hazards; Reserves and mortality.
- `lat.md/crops.md` — Forage enterprise; `lat.md/environmental-systems.md` — Manure management; Manure application; Waste handling; Manure storage and valorization.
- `lat.md/tool-catalog.md` — Field and animals; Money and risk; `lat.md/tool-plumbing.md` — Livestock tools; Livestock sales and processing; `lat.md/tool-domains.md` — Registry groups; Schema fallbacks; Argument normalization.
- `lat.md/compliance-trade.md` — Food safety; Compliance filings; `lat.md/marketing-channels.md` and `lat.md/events-markets.md` — prices, market rhythm, and sale paths; `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/runner-scripts.md#Stress packs and scenario families` — V4 scenario sweep (current implemented state); `lat.md/validity-evidence.md#Coverage and methodology` — Agent-readiness v4 remediation sweep; `lat.md/error-model.md#Validation boundaries` — Error handling and trust boundaries; `lat.md/validity.md#Publication gates` — Gates and verification. Use earlier audits only as leads after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a cattle-only enterprise is supposed to be able to do. Pay attention to `realism_v1` with the `livestockDetail: cohort|individual` run option (`src/farmbench/engine/run-config.ts`), since herd depth is central to this strategy.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this cattle farm and turning a profit. Choose and record a fixed seed, ruleset, livestock-detail setting, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves this persona. The agent buys cattle, houses/pastures them, breeds and calves them, feeds/colostrums them, milks and cools milk if dairy, grows calves if beef, runs health programmes and routine husbandry, handles manure, and sells milk, calves, culls, or graded carcasses. It does not sell crops, eggs, or honey.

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

1. **Orientation** — `get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`, `manage_forage` `status`, `get_profit_levers`, and `get_observation`; can the agent see calving dates, lactation stage, care-due reasons, feed cover, manure standing, and the next enabling tool?
2. **Acquisition** — `buy_livestock` for `dairy_cow`/`beef_cow_calf`/`feedlot`, `order_input` for feed/additives/minerals/bedding, `manage_forage` `schedule`/`test`/`budget`/`status`, `manage_pasture` `assign`/`status`, and housing capacity; trace purchase age defaults, starter reserves, delivery, work-order activation, and cash.
3. **Reproduction** — `manage_livestock` `breed`/`parturition`/`calving`/`pregnancy_check`/`assist_birth`/`colostrum`, `give_colostrum`, `schedule_sync_protocol`, `transfer_embryo`, and `manage_livestock` `cull_advice`; verify breeding windows, gestation, Night resolution, newborn/colostrum state, dystocia recovery, and cull economics without caller-forged gestation or skill.
4. **Feeding and health** — `mix_tmr`, `manage_livestock` `feed`/`water`/`minerals`/`treat`/`call_vet`, `schedule_health_programme`/`run_herd_diagnostic`, `manage_herd_work` `schedule`/`weigh`/`drench`/`trim`, and species-appropriate `manage_livestock` `dehorn`/`castrate`/`tag_id`/`hoof_trim`/`dental`; trace ration phase changes, reserve cover, BCS, vaccine cold chain, withdrawal, resistance, biosecurity, movement certificates, and standstill recovery.
5. **Milk/growth** — `manage_livestock` `collect`/`set_milking`/`dry_off`, `manage_dairy` `get_dairy_status`/`cool_tank`/`service_cooler`, the milking-parlor or serviced robotic-milker gate, Wood's lactation curve, components/SCC, tank cooling and dump, plus `manage_livestock` `growth_curve`/`age_class` for beef and `manage_markets` `weight`; verify persisted quality reaches settlement rather than caller labels.
6. **Manure and compliance** — `get_mmp_status`, `apply_manure`, `manage_manure` `register`/`status`/`haul`/`sell`/`pile`/`turn`/`apply`, waste/dead-stock duties, setbacks, winter bans, and Night fees; reconcile nutrient units, facility volume, application records, alerts, and penalties.
7. **Sale** — milk lots through `sell_product`; `process_livestock` for `beef-calf`/`cull-cow`/`graded-carcass`; `send_to_processing`, `manage_livestock` `sell`/`auction`/`processor_delivery`, processor capacity, auction fees/reserves, movement certificates, and standstills; verify every outlet uses the same sale gates and posts cash or receivables once.
8. **Profit** — test whether a 305-day lactation with dry-off, a calf-to-finish cycle, or a replacement path can pay back inside 365 days after feed, veterinary, manure, processing, and financing costs; reconcile cash, receivables, herd value, and NAV, then repeat a cycle and verify invariants and terminal state.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `src/farmbench/engine/dairy-operations.ts#shouldDryOff`, `src/farmbench/engine/dairy-operations.ts#milkComponentPricing`, `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY`, `src/farmbench/engine/calibrated-livestock.ts#woodLactationYieldLbPerDay`, and `src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue` — prove calibrated values are consumed by live collect/sale paths, the parlor/robot gate is reachable, and cold-chain/SCC/withdrawal outcomes agree at collection and sale.
- `src/farmbench/engine/livestock-breeding.ts#advanceGestation`, `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight`, `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`, and `src/farmbench/engine/labor-system.ts#createLaborSystem` — trace breeding, calving, diagnostics, and timed AI through real Night callers, paid ledger entries, bounded records, and actionable failure recovery.
- `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty`, `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg`, `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `src/farmbench/engine/livestock-reserves.ts#dailyMortality`, and `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` — verify ration/forage units, phase and bunk effects, growth, feed budget, and mortality use persisted inventory and herd truth rather than caller labels.
- `src/farmbench/engine/manure-management.ts#manureManagementStatus`, `src/farmbench/engine/manure-application.ts#manureSetbackCheck`, `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment`, `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`, `src/farmbench/tools/registry/manure.ts#manureToolEntries`, `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`, and `src/farmbench/engine/state/manure-invariants.ts#assertManureApplicationRecords` — distinguish MMP status, field application, storage, and compost paths; check N/P/K units, winter/setback rejection, overflow, fees, and live observations.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, and `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` — compare product, live-sale, auction, processor-delivery, and `send_to_processing` behavior; check caller-trusted economics, weight/head/lb conversions, duplicate ids, all-outlet gate parity, and receivable collection.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — verify breeding/health/tank/manure alerts name enabling tools, veterinary and sale postings reconcile cash, and herd, inventory, debt, receivables, and NAV survive the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit poultry, apiary, greenhouse, or crop-sale tech trees except where they feed or house cattle (forage, pasture, purchased feed, housing, manure). Owner fatigue matters only as an operational labor constraint.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/cow-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/manure-management.ts`, `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/manure.ts`.
Resolved since audit: COW-03 - `src/farmbench/engine/observe.ts#manureReadinessObservation` merges MMP/storage/application records with enabling tools; COW-02 dairy-status discovery (`manage_dairy action=get_dairy_status`); COW-04 disclosure via `syntheticNmpThresholdEnforcementStatus`.
Still open (High): COW-01 - no fixed-seed dairy- or beef-only margin; the published mixed reference is unprofitable on seeds 1-3. COW-04's enforcement-disabled half also remains (`SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` is still `'disabled'`). Also open: milk settles on the catalog 42c/lb quote while the calibrated Class III base only forms settlement multipliers, and the dry-off alert fires at day 305 (`shouldDryOff` default `dryPeriodDays = 0`) although dry-off is applied at day 245.
