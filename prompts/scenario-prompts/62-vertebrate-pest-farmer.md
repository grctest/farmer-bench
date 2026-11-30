# Prompt: The vertebrate-pest farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a wildlife-damage manager** whose edge is exclusion — scouting deer, geese, crows, voles, and rabbits, then installing netting, exclusion, repellent, and rodent controls before stage-weighted damage compounds. The purpose is to find out whether this narrower wildlife tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/precision-agronomy.md` — Pest pressure and Vertebrate pests.
- `lat.md/crops.md` — Soil and Yield and harvest.
- `lat.md/community-welfare.md` — Community standing.
- `lat.md/finance.md` — Ledger and Night settlement.
- `lat.md/tool-domains.md` — Registry groups, Schema fallbacks, and Argument normalization.
- `lat.md/tool-catalog.md` and `lat.md/tool-plumbing.md` — current wildlife and field-work owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a wildlife-defended operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this uneaten farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent scouts for pressure, installs matched controls, watches efficacy decay, and re-installs before damage peaks. It does not spray insects, trade, or run livestock — wildlife exclusion is the whole edge, and unlike the IPM scout it tests the seeded vertebrate path rather than the insect/disease path.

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

1. **Orientation** — trace `get_wildlife_status`, `get_field_status`, and `get_observation`: can the agent see noisy observed pressure, staleness, controls, and enabling tools without hidden draws?
2. **Scouting** — trace `scout_wildlife`: field aliases, standard scouting fee, noise bounds, bounded observations, and creation of the optional wildlife seam.
3. **Controls** — can the agent discover species targets, crop coverage, cost, and efficacy for exclusion, netting, repellent, and rodent profiles before installation?
4. **Installation** — trace `install_wildlife_control`: control aliases, cash posting, active-control pruning, record caps, unique IDs, and dated expiry.
5. **Efficacy** — trace control decay and stage-weighted damage through crop quality and harvest; verify a control suppresses only existing loss and never creates damage.
6. **Alerts and standing** — trace high-pressure alerts, stale observations, crop-damage complaints, Night complaint settlement, and neighbour-standing effects.
7. **Profit** — compare protected and unprotected fields through yield, crop sale gates, cash, and NAV over the fixed-seed 365-day horizon, including repeat scouting and re-installation.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Verify exact phases, `fieldId`/`field_id`, `controlId`/`control_id`, read-only status behavior, and duplicate registrations.
- `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES`, `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS`, `src/farmbench/engine/wildlife.ts#wildlifePressure`, `src/farmbench/engine/wildlife.ts#wildlifeObservation`, `src/farmbench/engine/wildlife.ts#recordWildlifeObservation`, `src/farmbench/engine/wildlife.ts#installWildlifeControl`, `src/farmbench/engine/wildlife.ts#controlEfficacy`, and `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor`; verify the isolated `wildlife` stream in `src/farmbench/core/rng.ts#RNG_STREAMS`, seasonal/vulnerability windows, noise, caps, and unique IDs.
- Production reach through `src/farmbench/engine/agronomy.ts#fieldPestQuality` and `src/farmbench/engine/agronomy.ts#createAgronomySystem`; verify `wildlifeFieldFactor` is exactly one when the seam is absent and that scouting or installing a control does not itself invent hidden damage.
- Discovery and complaints through `src/farmbench/engine/wildlife.ts#observedWildlifePressure`, `src/farmbench/engine/wildlife.ts#wildlifeAlerts`, `src/farmbench/engine/wildlife.ts#wildlifeCropDamageComplaint`, `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS`, `src/farmbench/engine/community.ts#recordNeighbourComplaint`, `src/farmbench/engine/community.ts#applyCommunityComplaintEvents`, and `src/farmbench/engine/observe.ts#buildObservation`; check observation freshness and whether alert-enabling tools actually exist.
- Settlement and durability through `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`; verify cash/ledger agreement, control and observation caps, next-tick and year-boundary persistence, and repeat cycles.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit insect/disease control, fertility, irrigation, or marketing except where a wildlife decision directly changes them. The lens is whether vertebrate-pest management is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/vertebrate-pest-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: No new-export symbol is wildlife-specific; re-verified authorities are `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` and `src/farmbench/engine/wildlife.ts#freshWildlifeObservation`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/systems.ts`.
Resolved since audit: M-62-2 (`wildlifeTreatmentDecision` returns real treat/threshold/net-benefit fields; `get_wildlife_status` publishes them and `install_wildlife_control` accepts `enforcePayback`), stale status pressure (`freshWildlifeObservation` backs the status read), hidden catalogue (`WILDLIFE_CONTROLS` published).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) M-62-1 - a paid scouting observation activates seeded `wildlifePressure` damage with no control installed, and the hidden pressure driving the loss is still not exposed.