# Prompt: The species-chore steward farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a chore steward** whose edge is routine — registering species detail for poultry, small-ruminant, and guardian-dog herds and performing brooder, litter, egg-collection, hoof, parasite, and walk chores on schedule. The purpose is to find out whether this narrower species-chore tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — **Species-specific husbandry**, **Predation and barn hygiene**, **Welfare and husbandry**, and **Housing and grazing**.
- `lat.md/livestock.md` — **Herds**, **Detail levels**, and **Poultry lifecycle and hatchery**.
- `lat.md/community-welfare.md` — **Animal care**, **Housing and pasture**, and **Community standing**.
- `lat.md/machinery-labor.md` — **Labor** and **Hiring, morale, and comp**; `lat.md/scheduler.md` — **Work orders**, **Capacity**, and **Scheduling loop**.
- `lat.md/finance.md` — **Ledger** and **Night settlement**; `lat.md/finance-night.md` — **Lifecycle and structure wear**.
- `lat.md/scoring.md` — **NAV and outcomes** and **Single-authority valuation adjustments**.
- `lat.md/tool-catalog.md` — **Field and animals** and **Crop and animal expansion**; `lat.md/tool-plumbing.md` — **Livestock tools**.
- `lat.md/validity-evidence.md#Coverage and methodology` — **Agent-readiness v4 remediation sweep**; `lat.md/lat.md` and `lat.md/provenance-integrity.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd and labour passes, and the public tool surface are supposed to work, and what a chore-kept herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this chore-perfect farm and turning a profit. Use a documented fixed seed and the public tool surface. The agent registers each eligible herd, performs every chore on its interval, tracks litter and egg/product effects, and answers due-work alerts. It does not diagnose disease, formulate rations, or market — chore discipline is the whole edge, and unlike production livestock farmers it tests the paid-chore seam that changes litter, eggs, and check stamps rather than growth curves.

Record the seed, ruleset, opening scenario, and horizon for every artifact or authorized probe. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first and form current findings before consulting prior audits; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**; a source-only audit may establish a defect or impossibility, not runtime success.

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

1. **Orientation** — use `get_species_status`, `get_herd_status`, `get_welfare_report`, and `get_observation`; verify eligible species, registration state, due chores, intervals, costs, and health effects are visible. Prove guardian-dog herds are reachable through public acquisition/opening state rather than assuming the species mapping is sufficient.
2. **Registration** — trace `register_species_detail` with `herdId`/`herd_id`; verify free enrollment, species gates, `PRECONDITION_FAILED` on repeat registration, and the documented ability of `perform_species_chore` to enable the seam implicitly.
3. **Chore execution** — trace `perform_species_chore` with `herdId` and `choreId`/`chore` for `check_brooder`, `manage_litter`, `collect_eggs`, `hoof_check`, `parasite_check`, and `walk_guardian_dogs`; verify M/A/E phase locks, species compatibility, cash checks, repeat-interval behavior, and direct labour/cash postings.
4. **State effects** — verify litter condition, brooder temperature, egg units, care-ledger stamps, and health deltas persist and reach production, welfare, saleable inventory, or care reads; a stamp without a consumer is not an implemented effect.
5. **Alerts and Night effects** — compare `speciesChoreAlerts`, `get_species_status`, and `get_observation`; then trace `advanceSpeciesChoresNight` and search every caller. Verify litter decay, brooder expiry, missed-chore notices, and neglect penalties actually run on owner-only and hired-crew farms.
6. **Predation interplay** — trace the separate `manage_predation` opt-in and `advancePredationNight`; verify guardian-dog walks or predator controls change risk only through persisted state, and do not assume a chore automatically registers or services predation controls.
7. **Profit and repeatability** — complete repeated daily and interval chores across a 365-day season; verify egg/litter/health/care effects change cash or NAV, duplicate same-day calls fail safely, and technical support is reported separately from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on species chores and their live consumers. Specifically verify:

- `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail`, `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`, and `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`; establish the last helper's live caller or record its absence.
- `src/farmbench/engine/care.ts#CARE_TASK_SPECS`, `src/farmbench/engine/care.ts#careStatus`, `src/farmbench/engine/care.ts#herdIsNeglected`, and `src/farmbench/engine/care.ts#recordCareTask`; verify chore stamps reach welfare and health.
- `src/farmbench/engine/predation.ts#registerPredation`, `src/farmbench/engine/predation.ts#predationRisk`, `src/farmbench/engine/predation.ts#advancePredationNight`, `src/farmbench/engine/predation.ts#installPredatorControl`, and `src/farmbench/engine/predation.ts#predationAlerts`.
- `src/farmbench/engine/labor-system.ts#createLaborSystem` and `src/farmbench/engine/labor-system.ts#runNightDomainPasses`; compare owner-only and hired-crew paths and verify every claimed Night caller.
- `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`, `src/farmbench/tools/registry/predation.ts#predationToolEntries`, and `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; verify schemas, aliases, phases, prerequisites, and result codes.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, and `src/farmbench/engine/observe-alerts.ts`; verify due chores, litter, walk effects, and enabling tools are not truncated away.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Across the loop, explicitly check duplicate herd/chore/notice IDs, integer egg and head quantities, direct-charge capacity bypass, schema parity for `choreId`/`chore`, rejection rollback, and recovery across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit disease diagnostics, ration formulation, breeding, or marketing except where a chore directly changes them. The lens is whether species chores are live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/species-chore-steward-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`.
Changed files: `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/tools/registry/species-husbandry.ts`.
Resolved since audit: The prior walk finding is not reproducible - `performSpeciesChore` writes no `guardian_dog` control, and `assignedGuardianReduction` consumes the persisted walk stamp; `advanceSpeciesChoresNight` has a live caller in `labor-system.ts#runNightDomainPasses`. Re-check each older finding against current source rather than assuming the new egg-value constant closes the egg-haircut item.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) `mortality_pickup` is a paid no-op - it charges 1,200 cents but no `performSpeciesChore` branch retires dead stock or clears the disposal clock; (Medium) chore intervals are advisory at execution (only same-tick repeats are refused); (Low) the `collect_eggs` description still says "counting only, no saleable lot" while the handler mints a graded egg lot, and the egg warm-storage haircut is unreachable for lots minted without `holdingTempC`.