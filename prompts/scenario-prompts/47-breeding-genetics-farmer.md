# Prompt: The breeding and genetics farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a herd geneticist** whose edge is the gene pool — selecting matings by index under an inbreeding ceiling, timing breeding windows and gestation, and using synchronisation, timed AI, and embryo transfer to lift herd quality. The purpose is to find out whether this narrower genetics tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Genetics and breeding, Disease and health, Movement, processing, and reportables, Advanced reproduction, Herd-work days.
- `lat.md/livestock.md` — Herds, Detail levels, Dairy and processing.
- `lat.md/nutrient-herd-detail.md` — Cohort and animal limits.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Night settlement, Lifecycles and reports.
- `lat.md/scoring.md` — NAV and outcomes, Optional NAV buckets and settlement posting.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — livestock, depth, advanced reproduction, observation, and dispatcher contracts.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current remediation and trust-boundary leads, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this ever-improving herd and turning a profit. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent ranks parents by selection index, respects the inbreeding ceiling and pedigree math, books sync protocols and timed AI, performs donor-to-recipient embryo transfers, and culls and replaces on value. It does not formulate rations, manage grazing, or market aggressively — genetic gain is the whole edge, and unlike production-focused livestock farmers it tests the mating decision rather than the feeding program.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's viability.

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

1. **Orientation** — `get_genetics`, `get_herd_status`, and `get_advanced_reproduction_status`; verify EPDs, pedigree depth, selection goals, inbreeding, replacement pressure, breeding state, protocol/transfer records, and paging.
2. **Mate selection** — `manage_livestock action=genetics|mating_plan` and `get_genetics`; verify ledger-derived versus caller-supplied candidates, selection-index weights, pedigree coefficient, ceiling rejection, species/age/condition gates, and whether recommendations mutate breeding state.
3. **Breeding windows** — `manage_livestock action=breed method=natural|ai`, `manage_livestock action=pregnancy_check`, and `manage_livestock action=parturition`; verify species windows, rebreeding delay, gestation units, heat/conception rolls, semen/tank costs, scheduled birth identity, and Night gestation advancement.
4. **Assisted reproduction** — `schedule_sync_protocol`, `transfer_embryo`, and `manage_livestock action=breed method=ai`; verify protocol IDs, breedable/open-herd prerequisites, costs, donor/recipient compatibility, seeded success, pending AI resolution, and duplicate protocol/transfer records.
5. **Culling** — `manage_livestock action=sell|auction`, `send_to_processing`, and processor queues; verify state-derived cull class/value, genetics premium/discount, standstill, quarantine, withdrawal, movement certificate, welfare, fees, and all-outlet gate parity.
6. **Ledger bounds** — `get_genetics cursor=... limit=...`; verify genetics record cap, archival order, stable animal/parent IDs, offspring creation at birth, duplicate-record prevention, and continued recording on large herds.
7. **Profit** — trace protocol/AI/transfer costs, gestation and calf crop, genetic value adjustments, cull proceeds, inventory/head changes, cash, and NAV; test whether genetic gain can settle inside 365 days and separate one-year economics from multi-year potential.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — schema/alias parity, livestock-only availability, idempotency, and rollback.
- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus`, and `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` — exact genetics actions, paging, caller candidate overrides, read-only recommendations, and live callers.
- `src/farmbench/engine/livestock-genetics.ts#selectMatings`, `src/farmbench/engine/livestock-genetics.ts#selectionIndex`, `src/farmbench/engine/livestock-genetics.ts#inbreedingCoefficient`, and `src/farmbench/engine/livestock-genetics.ts#pedigreeInbreedingPct` — current owner of pedigree math, EPD units, ceiling semantics, and candidate trust boundaries.
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock`, `src/farmbench/engine/livestock-breeding.ts#breedingReady`, and `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` — natural/AI authority, caller gestation input, conception costs, scheduled birth IDs, Night caller, and cross-year boundaries.
- `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`, `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol`, `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight`, `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo`, and `src/farmbench/engine/livestock-ration.ts#conceptionProbability` — protocol/transfer schemas, donor/recipient rules, seeded outcomes, semen/heat/tank inputs, fees, duplicate IDs, and live Night caller.
- `src/farmbench/engine/livestock-genetics.ts#resolveCalvingGenetics`, `src/farmbench/engine/livestock-genetics.ts#geneticsBookValueAdjustment`, and `src/farmbench/engine/livestock-cohorts.ts#appendGeneticsRecord` — parent/offspring persistence, calving effects, value premium/discount, and actual sale/NAV consumers.
- `src/farmbench/engine/livestock-cohorts.ts#GENETICS_LEDGER_CAP`, `src/farmbench/engine/livestock-cohorts.ts#ensureIndividuals`, `src/farmbench/engine/livestock-cohorts.ts#expressEpd`, and `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` — ledger cap, animal IDs, EPD expression, per-head withdrawal/deadstock gates, and record survival.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`, and `src/farmbench/tools/registry/markets.ts#marketsToolEntries` — all-outlet sale parity, state-derived cull value, caller-price rejection, head-count integrity, and receivable settlement.
- `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — pending-AI visibility, actionable deadlines, balanced costs, unique records, and durability.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration formulation, grazing, housing, or price strategy except where a breeding decision directly changes them. The lens is whether genetic improvement is live and economical within a 365-day horizon.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/breeding-genetics-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.
Resolved since audit: BG-17 (correct public sale surface), BG-15 `ledgerBreedingCandidates` is the ledger-sourced candidate authority, and BG-16 (`advancedReproductionAlerts` now sets `enablingTool: 'get_advanced_reproduction_status'`).
Still open (High): F-BG-09 - the embryo-donor stamp (`embryoDonorGenetics`) is set on a successful transfer but never cleared, so every later calf from that herd inherits the donor EPDs, dam id and inbreeding coefficient.
Matching audit re-read: `prompt_results/agent-readiness-v6/breeding-genetics-farmer/findings-and-fixes.md`.
