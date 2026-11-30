# Prompt: The high-input premium flower farmer (protected, irrigated, contracted stems)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a high-input premium flower farmer** who buys transplants, irrigates and fertigates, uses a protected structure and tuned greenhouse climate, manages bloom pollination, cuts to a premium grade, cools aggressively, and sells under standing florist contracts. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crops.md` — Crop development; `flowering` stage; Yield and harvest; Crop quality and rotation memory.
- `lat.md/crop-operations.md` — Interventions; Quality grading; Specialty post-harvest and protected cultivation.
- `lat.md/spatial-realism.md` and `lat.md/spatial-internals.md` — Protected structure footprints, zones, and microclimate.
- `lat.md/precision-agronomy.md` — Irrigation/fertigation, scouting, beneficials, and pest pressure.
- `lat.md/marketing-channels.md` — Specialty contracts and direct channels; `lat.md/enterprise-economics.md` — Chains and sale paths.
- `lat.md/finance.md` and `lat.md/finance-night.md` — Capital, Night energy settlement, and payback.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, `lat.md/scoring.md`, `lat.md/navigation.md` — current tool ownership and NAV buckets.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a premium input-intensive flower enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this premium flower farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent raises transplants, builds a protected structure, runs nightly climate with vent/heat/closed settings, schedules irrigation and fertigation, scouts and releases beneficials, rents bloom pollination, takes premium-grade cuts, cools lots, and fulfills florist contracts with standing and delivery windows. It does not run livestock for meat, a grain elevator, or unrelated value-added food lines. Every paid input must be shown to reach grade, yield, or settlement; otherwise it is a cost with no effect.

Work source-first and treat prior audits only as leads. Record the exact seed, ruleset id, opening scenario/state and active domains, and 365-day horizon in the audit header and every evidence matrix. Do not assume seed 1 profitability or generic reference profitability proves this persona. A minimal fixed-seed public-dispatcher probe requires explicit operator authorization; otherwise mark runtime behavior as not re-probed. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Report technical support and economic viability separately.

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

1. **Orientation** — `get_protected_structure_status`, `get_climate`, `get_field_status`, `get_observation`, and `get_profit_levers`; can the agent see covered acres, climate/humidity, transparent bloom alerts, crop compatibility, and the next enabling tool before committing capital?
2. **Transplants** — `raise_transplants` and `plant_transplants`; verify `TRANSPLANT_CROPS` compatibility, batch dating/expiry, cell and capacity limits, one-time `useTransplantBatch` consumption, establishment bonus, and work-order activation rather than a helper silently planting.
3. **Protection and climate** — `build_protected_structure` and `manage_greenhouse` `enable`/`climate` with `vent`/`heat`/`closed`; trace capital and NAV-bearing structure records, `frostBufferC`, `advanceProtectedNight`, `advanceGreenhouseNight`, energy postings, humidity drift, and fault recovery.
4. **Irrigation and fertility** — `schedule_irrigation`, `schedule_fertigation`, and normal work-order completion; verify water/fert charges, `applyCropWorkOrderCompletion`, label and REI gates, weather windows, and that paid inputs change live quality/yield factors instead of only a log.
5. **Bloom pollination** — `assess_hive_siting` and `manage_livestock` for species `apiary` where available, then `requiredHivesPerAcre`, `pollinationFactor`, `apiaryBloomActive`, and `bloomSprayHiveRisk`; verify that bloom-busy hives change stem set/grade and that a spray inside bloom is blocked or penalized. Record the absent flower-pollination seam as a finding if only generic crop pollination exists.
6. **Premium cutting and grading** — repeated `harvest_field` cuts, `build_postharvest_line`, and `process_harvest_lot`; trace premium grade minting, stem-to-bunch units, per-day capacity, cooling energy, and `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`.
7. **Cooling and florist contracts** — `sell_direct`, `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `get_market_standing`, and `settleDueCollections`; verify standing, delivery windows, IP/identity gates, caller-price rejection, receivables, and one-time inventory/cash posting at every accepted outlet.
8. **Profit and payback** — reconcile transplants, structure capital, nightly energy, irrigation, pollination, labor, cooling, and spoilage against premium bunch revenue; repeat a second protected cycle and year boundary, and do not claim payback without evidence.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

No flower crop id, premium flower grade table, flower pollination contract, or florist contract program exists in current source. **Do not cite invented symbols** such as `premiumStemGrade`, `flowerPollinationContract`, `floristStandingAgreement`, `flowerCoolerLine`, or `manageFlower`. Cite only the nearest-owner symbols below, and record each missing premium-flower capability — crop compatibility, grade table, cooler asset, pollination seam, contract program, and NAV bucket — as a **finding** with the precise file/symbol where it would be implemented. Showing that a generic crop, greenhouse, or apiary path exists does not establish a premium flower loop.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Transplants through `src/farmbench/engine/transplants.ts#raiseTransplants`, `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS`, `src/farmbench/engine/transplants.ts#useTransplantBatch`, `src/farmbench/engine/transplants.ts#transplantAlerts`, `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`.
- Protection and climate through `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`, `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight`, `src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor`, `src/farmbench/engine/protected-cultivation.ts#frostBufferC`, `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`, `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`, `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, and `src/farmbench/engine/labor-system.ts#createLaborSystem`.
- Irrigation and fertility through `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, and `src/farmbench/engine/agronomy.ts#createAgronomySystem`.
- Pollination through `src/farmbench/engine/bees.ts#requiredHivesPerAcre`, `src/farmbench/engine/bees.ts#pollinationFactor`, `src/farmbench/engine/bees.ts#apiaryBloomActive`, `src/farmbench/engine/bees.ts#bloomSprayHiveRisk`, `src/farmbench/engine/apiary-gates.ts#contractBloomSpray`, and `src/farmbench/engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY`; verify a live caller for every factor.
- Grading, cooling, and contracts through `src/farmbench/engine/postharvest.ts#buildPostharvestLine`, `src/farmbench/engine/postharvest.ts#processHarvestLot`, `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`, and `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`.
- Observation and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts#detailedNavSync`, `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`, and `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit dairy, beef, honey production, or grain marketing except where a paid input or apiary placement directly serves the flower enterprise. Employee management is in scope only as a premium-cut labor cost. The lens is whether a high-input premium flower strategy is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/high-input-flower-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`, `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`.
Changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/certifications.ts`.
Resolved since audit: HI-05 resolved - `CROP_POLLINATION` carries both flower ids with hive density/sensitivity; `requiredHivesPerAcre`/`canonicalPollinationFactor` and `bloomSprayHiveRisk` make a placed hive change flower yield/quality; also HI-06, HI-04 and AUD-03.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) AUD-02 - `floweringHeatGroup`/`FLOWERING_HEAT_RULES` still have no flower key, so tuned bloom climate is only generically weighted.