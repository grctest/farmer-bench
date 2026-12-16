# Prompt: The advanced-reproduction farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an assisted-breeding technician** whose edge is conception — booking synchronisation protocols, resolving timed AI at Night, and performing donor-to-recipient embryo transfers on breedable herds. The purpose is to find out whether this narrower assisted-reproduction tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Advanced reproduction; Genetics and breeding; Nutrition and growth.
- `lat.md/livestock.md` — Herds and Detail levels.
- `lat.md/finance.md` — Ledger.
- `lat.md/tool-domains.md` — Registry groups, Schema fallbacks, and Argument normalization.
- `lat.md/tool-catalog.md` and `lat.md/tool-plumbing.md` — current advanced-reproduction and livestock owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night reproduction passes, and the public tool surface are supposed to work, and what an assisted-breeding herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this high-conception herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent books one paid protocol per breedable herd, resolves timed AI on the conception stream, transfers embryos from donors to recipients, and tracks pending AI to calving. It does not select matings by index, manage natural service, or market — assisted conception is the whole edge, and unlike the genetics farmer it tests the protocol and transfer mechanics rather than parent selection.

Record the exact seed, ruleset, opening scenario, livestock-detail level, and 365-day horizon for every run or artifact; distinguish `herd` detail from `cohort`/`individual` detail where relevant. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**.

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

1. **Orientation** — trace `get_advanced_reproduction_status`, `get_herd_status`, and `get_genetics`: are breedable species, age/condition, open status, pending AI, transfers, and next actions visible?
2. **Protocol booking** — trace `schedule_sync_protocol` with exact IDs `ovsynch`, `presynch`, and `co_synch`: herd/protocol schema parity, one incomplete protocol per herd, cost, interval, and cash posting.
3. **Timed AI** — trace Night resolution on the recorded 7/10/14-day AI date, conception probability, weather, efficacy, seeded outcome, and breeding-state mutation; do not assume every protocol resolves on the next Night.
4. **Embryo transfer** — trace `transfer_embryo`: donor/recipient schema aliases, compatible owned herds, open recipient, cost, seeded success, and records on both sides.
5. **Alerts** — trace pending/overdue AI alerts, enabling follow-ups, failure recovery, and status persistence.
6. **Calving** — trace assisted conceptions through gestation, scheduled/Night birth processing, live births, colostrum reserves, and herd value.
7. **Profit** — compare assisted, failed, repeated, and omitted protocols through conceptions, births, productive head, fees, cash, and NAV within 365 days.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Specifically reconcile handler `donorHerdId`/`recipientHerdId` with schema and alias `donorId`/`recipientId`, and verify `protocolId` is admitted.
- `src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS`, `src/farmbench/engine/advanced-reproduction.ts#breedable`, `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol`, and `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight`; verify exact protocol IDs, readiness, record caps, incomplete-protocol exclusion, AI-date rollover, and one-time completion.
- Conception and genetics through `src/farmbench/engine/livestock-ration.ts#conceptionProbability`, `src/farmbench/core/rng.ts#RNG_STREAMS`, `src/farmbench/engine/livestock-genetics.ts#syncProtocolSireSelection`, and `src/farmbench/engine/livestock-genetics.ts#syncProtocolConception`; search callers and distinguish live protocol effects from advisory genetics helpers.
- Embryo transfer through `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` and `src/farmbench/engine/advanced-reproduction.ts#EMBRYO_TRANSFER_SUCCESS`; verify species compatibility, distinct owned herds, recipient readiness, donor accounting, seeded success, cost, and unique transfer IDs.
- Live Night and calving through `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`, `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, and `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth`; verify assisted pregnancies enter the same gestation/birth path exactly once.
- Observation, settlement, and durability through `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`; verify pending alerts, balanced fees, bounded records, unique IDs, cash/ledger agreement, and a second protocol cycle.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit parent selection, natural service, pregnancy-check scheduling, or marketing except where an assisted-breeding decision directly changes them. The lens is whether assisted reproduction is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/advanced-reproduction-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/engine/livestock-cohorts.ts`.
Resolved since audit: Prior missing unique transfer id is resolved (`ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}`); the private-settlement concern is out of persona scope.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: AR-01 and AR-02 are not reproducible (`protocolId`/`donorHerdId`/`recipientHerdId` are in the provider key tables, and `scheduleSyncProtocol` rolls `aiDay` into the next year); residual Low F6 - the ET forecast row still clamps `dueDay` to day 365 of the same year. Remaining Medium findings: timed AI never receives a sire/semen/nitrogen selection (`syncProtocolSireSelection` is inert), the 8-protocol cap is lifetime because completed records are never pruned, `transferEmbryo` skips the age/condition breeding-readiness check, and embryo transfers are unbounded with a one-sided donor trail.