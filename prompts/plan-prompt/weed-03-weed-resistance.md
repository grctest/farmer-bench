# Prompt: weed-tool ladder and resistance (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `weed-tool ladder and resistance` (the herbicide/weeder/hoe ladder and same-mode resistance)**. The question is whether **this one weed mechanism** is simulated end to end: its live dynamics (`resistanceFactorAfterSpray` uses `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` and +0.05 tank-mix conflict, and is called from `agronomy.ts`), its advisory boundary (`projectResistanceTrajectory` is advisory-only despite being the published multi-season projection), the tool and cost decision, cross-season persistence and observation.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/crops.md` — Soil; weed seedbank and herbicide carryover.
- `lat.md/compliance-trade.md` — Application label checks; weed-tool economics.
- `lat.md/precision-agronomy.md` — Pest pressure and resistance.
- `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — Cost and settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Weed and spray tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for weed-tool ladder and resistance is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season managing `weed-tool ladder and resistance` on a field. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent reads the state, chooses a legal tool from the published ladder, pays the cost and verifies the state persists. The weed system is soil state, not a weed-program strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for weed-tool ladder and resistance

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these weed system-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and state.** The weed system is `weed-tool ladder and resistance` (the herbicide/weeder/hoe ladder and same-mode resistance). Verify the profile/state shape is catalog- or engine-derived, bounded and exposed through `scout_field`, with state-derived numbers rather than caller labels.

2. **Dynamics and live callers.** Verify `application-constraints.ts#resistanceFactorAfterSpray` (`RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +0.05 tank-mix conflict) has live callers in `agronomy.ts` and `spatial-nutrients-spray-health.ts` and persists a real same-mode penalty.

3. **Advisory separation.** Verify `pests.ts#projectResistanceTrajectory` is advisory-only despite being the published multi-season projection; require the audit to report that no cross-season projection reaches settlement.

4. **Control decision and economics.** Verify `weedToolDecision` and `WEED_TOOL_ECONOMICS` (weeder 800¢/ac 0.4 h, hoe 1,400¢/ac 0.6 h, herbicide 2,800¢/ac 0.1 h) choose a legal, stage-appropriate tool from state and charge the published cost through a real work order.

5. **Cross-season persistence.** Verify the `weed-tool ladder and resistance` state persists across a tick, a phase and a year boundary, and that a second season shows the carryover or resistance consequence of choices made in the first.

6. **Observation and alerts.** Verify scouting and `buildObservation` disclose current `weed-tool ladder and resistance` state, the decision thresholds and the next enabling tool, so the agent can act before the season is lost.

7. **Failure modes and recovery.** Enumerate an out-of-stage tool, an over-large weed for mechanical control, a non-row-crop hoe, insufficient cash, a blocked label and a duplicate application. Verify each rejection is specific, non-destructive and recoverable.

8. **Profit, invariants and repeatability.** Reconcile a fixed-seed year for `weed-tool ladder and resistance` through tool costs and the yield/grade preserved, repeat a second season to prove state persistence and `assertStateInvariants` holds, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`, `#projectWeedSeedbank`, `src/farmbench/engine/agronomy.ts` — that the dynamics and their live callers are correctly identified.
- `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `#weedToolDecision`, `#WEED_TOOL_ECONOMICS`, `src/farmbench/engine/spatial-nutrients-spray-health.ts` — that control decisions and resistance are production paths.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that weed state survives the tick and year boundary.

## 5. Scope guardrails

Keep scope on the single `weed-tool ladder and resistance` state and its control decision. Audit crops, sprayers and weather only where a weed action directly depends on them. A projection that never reaches settlement is the gap to expose.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/weeds/weed-resistance/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet`, `src/farmbench/engine/pests.ts#pestTreatmentChargeCents`, `src/farmbench/engine/application-constraints.ts#weedPassChargeCents`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/agronomy.ts`.
Resolved in current source (do not re-report as open):
- `resistanceFactorAfterSpray` has two live callers (agronomy spray settlement and `spatial-nutrients-spray-health.ts`) and `tools/registry/field-work-resistance.ts` publishes `RESISTANCE_LIMIT`.
- Audit now-fixed items hold: Night writers for carryover/seedbank and boundary validation are live.
Remaining caveat: `projectResistanceTrajectory` still has no production caller (tests only, WR-01), so no cross-season projection reaches settlement even though `agronomy.ts#fieldMoaResistance` settles current-season resistance; `projectWeedSeedbank` remains an advisory status reader by design (WD-03) and economics were not runtime-probed.
