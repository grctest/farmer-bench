# Prompt: The beneficial-insects farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a biological-control releaser** whose edge is living allies — buying beneficial releases that suppress named pest guilds for a bounded window instead of spraying. The purpose is to find out whether this narrower beneficials tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/precision-agronomy.md` — Pest pressure and Beneficial insects.
- `lat.md/crops.md` — Yield and harvest; Greenhouse climate and IPM.
- `lat.md/compliance-trade.md` — Application label checks.
- `lat.md/finance.md` — Ledger.
- `lat.md/tool-domains.md` — Registry groups, Schema fallbacks, and Argument normalization.
- `lat.md/tool-catalog.md` and `lat.md/tool-plumbing.md` — current field-work and greenhouse owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a release-based pest program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this spray-free-when-possible farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys releases matched to pest guilds, times them inside persistence windows, and skips the sprays they replace. It does not calibrate sprayers, trade, or run livestock — living control is the whole edge, and unlike the IPM scout it tests the purchase-and-persist path rather than the treat-or-wait decision.

Record the exact seed, ruleset, opening scenario, and 365-day horizon for every run or artifact; do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**.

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

1. **Orientation** — can the agent discover target pest guilds, field pressure, active releases, remaining persistence, and the next enabling tool from public reads rather than hidden constants?
2. **Profiles** — can the agent discover each beneficial's target pests, efficacy, cost, persistence, species/crop fit, and trade-offs before spending?
3. **Release** — trace `release_beneficials` and `manage_greenhouse action=beneficials`: schema aliases, phase locks, cash posting, bounded dated records, duplicate IDs, and the under-cover prerequisite.
4. **Suppression** — trace active releases through pest-specific suppression, crop quality, agronomy ticks, harvest yield, and settlement; verify non-target guilds are not accidentally suppressed.
5. **Neutrality** — verify fields without releases, expired releases, winter/year rollover, and absent greenhouse seams remain neutral and replay-stable.
6. **Spray interplay** — verify sprays expire releases as advertised and that avoided REI, drift, resistance, coverage, and fuel costs are real rather than narrative.
7. **Profit** — compare timely, mistimed, repeated, and omitted releases through yield, crop sale gates, cash, inventory, and NAV over the fixed-seed 365-day horizon.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` and `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Check `fieldId`/`field_id`, `beneficialId`/`beneficial_id`, and the greenhouse-only `beneficial` alias, including invalid-ID fallback behavior.
- `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`, `src/farmbench/engine/beneficials.ts#releaseBeneficials`, `src/farmbench/engine/beneficials.ts#beneficialSuppression`, and `src/farmbench/engine/beneficials.ts#beneficialFieldFactor`; then `src/farmbench/engine/agronomy.ts#fieldPestSuppression`, `src/farmbench/engine/agronomy.ts#fieldPestQuality`, and `src/farmbench/engine/agronomy.ts#createAgronomySystem`. Search every caller: distinguish the live pest-specific path from helpers with no production caller, and verify target matching, strongest-efficacy math, persistence clipping, and the no-release factor of exactly one.
- `src/farmbench/engine/pests.ts#PEST_PROFILES`, `src/farmbench/engine/pests.ts#advancePestPressure`, and `src/farmbench/engine/pests.ts#pestTreatmentDecision`; verify advisory helpers do not masquerade as live treatment or release effects.
- Under cover, trace `src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials`, `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`, and `src/farmbench/engine/greenhouse-climate.ts#greenhouseAlerts` through `src/farmbench/engine/labor-system.ts#createLaborSystem`; determine whether the greenhouse release counter changes production or is only stored.
- Spray interaction through `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome`, and `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`; verify release expiry, avoided costs, and rejection recovery.
- Discovery and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`. Check record caps, unique release IDs, cash/ledger agreement, NAV treatment, next-tick and year-boundary persistence, and a second release cycle.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit spray equipment, fertility, irrigation, or marketing except where a release decision directly changes them. The lens is whether biological control is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/beneficial-insects-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`, `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/observe-alerts.ts`.
Resolved since audit: H-61-1 (crop-wide catalog minimum removed; `cropRelevantBeneficialSuppression` narrows to crop-relevant guilds and returns exactly 1 for no release), M-61-2 (`BENEFICIAL_PROFILES` and active releases published), M-61-3 (`releaseBeneficials` filters active releases before the cap), and M-61-1/L-61-2 (settlement passes the settled guild; the greenhouse counter is recomputed nightly from dated records).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) BI-01 - a lot-backed release charges cash and consumes the lot without writing down its value; BI-02 - beneficials exist for only two pest guilds, so under-cover release is dead for typical greenhouse crops.