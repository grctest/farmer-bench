# Prompt: The pivot by water-right by field seam (two-entity interaction) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow seam: a serviced machine, a legal water right and field soil water must agree before any irrigation pass writes persisted water or energy cash**. Neither the machine nor the water-right entity audit can prove this interaction alone.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/plan-prompts.md#Land and water entities` (absent from this checkout) — land and water entity audit contract.
- `lat.md/land-water.md#Water rights` — right acquisition, feasibility and limits.
- `lat.md/land-water.md#Irrigation timing` — stage-weighted irrigation windows.
- `lat.md/precision-agronomy.md#Variable rate` — zone-level application factors.
- `lat.md/entity-readiness-implementation.md#Workers, land and water Medium/Low follow-up` (absent from this checkout) — the follow-up fixes this seam depends on.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase and domain; provider-visible; exported schema admits every action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain and opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler and Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run reaches terminal state without harness faults. Report technical support and economic viability separately.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger and NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Machine authority** — `servicePivot` restores the documented gain and `pivotUniformityFactor` publishes uniformity; a broken pivot cannot act as a functioning applicator.
2. **Feasibility gates** — `checkIrrigationFeasibility` rejects no-right, winter burst, saturated soil and bare-below-wilting before any soil or ledger write, using the state-derived clock.
3. **View versus writer** — `fieldWaterBudgetView` only reports limit, used and last event; only `applyIrrigateCompletion` may write field water.
4. **Zone settlement** — `settleVariableIrrigation` applies per-zone factors up to the documented cap once and consumes the right's litres with state-derived energy cost.
5. **Recovery and NAV** — a failed pass is visible as an enabling-tool alert, persists through the tick and year boundary, and pivot plus water-right NAV are counted once.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `src/farmbench/engine/water-rights.ts#pivotUniformityFactor`, `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView` — that feasibility is a gate and the view is read-only.
- `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`, `src/farmbench/engine/water-operations.ts#servicePivot` — that machine state and zone settlement are wired.

## 5. Scope guardrails

Keep scope focused on this one entity and the systems that make it work. Do not audit unrelated enterprises except where this entity directly depends on them. Hired labour and contractors are capacity inputs here, not management simulations. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/water/pivot-irrigation-field-seam/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`, `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`.
Changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/events.ts`.
Resolved in current source (do not re-report as open):
- SF-02 is resolved: setback distances now have a producer via `fieldSetbackDistancesFromFeatures` and `waterSetbackGate`.
- SF-03 drift is corrected: the budget view is a live advisory reader on `get_field_status`.
- SF-01 is addressed by typed feasibility codes plus `applyReplantFieldCompletion` for a failed pass.
Remaining caveat: SEAM-01 (feasibility commits normalized water state), SEAM-02 (settlement does not re-check the right's acreage), SEAM-03 (the pivot has no NAV of its own) and the Low WF-01 no-op `acres` argument remain open. No runtime probe was performed.
