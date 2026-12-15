# Prompt: The tipping-bucket rain gauge (installed sensor entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `rain_gauge` installed sensor**. The question is whether this one catalog row becomes a purchased, field-bound gauge whose published accuracy sharpens scouting and carries a NAV-safe residual, not a cosmetic readout.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/plan-prompts.md#Land and water entities` — land and water entity audit contract (absent from this checkout).
- `lat.md/information-programs.md#Sensors and subscriptions` — sensor catalog, noise bands and subscriptions.
- `lat.md/catalog-domains.md#Water, sensors, and contracts` — sensor catalog authority and provenance.
- `lat.md/precision-agronomy.md#Variable rate` — how a field reading reaches an action.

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

1. **Catalog identity and acquisition** — the `rain_gauge` row in `SENSOR_CATALOG` with accuracy, price and field scope is exposed through `get_sensors` and `buy_sensor`; a caller-forged id or price is rejected.
2. **Install and binding** — `createInstalledSensor` binds one gauge to one real field with a unique id; duplicate or unbound installs fail non-destructively.
3. **Honest error band** — `sensorNoiseMultiplier` derives the field-sensor band from published accuracy and `sensorKindsForFocus` confirms the gauge covers pest, weed and stand scouting but not moisture or weather truth.
4. **Decision reach** — a gauge reading changes at least one real scouting or intervention decision through the public surface, not merely a prettier prompt string.
5. **Settlement and recurrence** — purchase posts one cash expense, `sensorResidualCents` prices the installed device without minting value, and the gauge persists through the year boundary and NAV once.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`, `src/farmbench/engine/info-sensors.ts#createInstalledSensor`, `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` — that the catalog row, install and accuracy band are live.
- `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus`, `src/farmbench/engine/info-sensors.ts#sensorResidualCents`, `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` — that scope, residual and tool exposure agree.

## 5. Scope guardrails

Keep scope focused on this one entity and the systems that make it work. Do not audit unrelated enterprises except where this entity directly depends on them. Hired labour and contractors are capacity inputs here, not management simulations. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/sensor/rain-gauge/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`.
Changed files: `src/farmbench/engine/info-sensors.ts`, `src/farmbench/engine/info-subscriptions.ts`, `src/farmbench/tools/registry/info-advice.ts`, `src/farmbench/tools/registry/info-economy.ts`, `src/farmbench/engine/automation-assets.ts`, `src/farmbench/engine/observe-alerts.ts`.
Resolved in current source (do not re-report as open):
- RG-01 is resolved: `publishedSensorNoiseMultiplier` feeds irrigation advice instead of a separate 0.92 constant.
- RG-02/RG-03 drift is corrected: public field scope matches the focus map and residual uses the installed public kind.
- Field existence is validated before cash moves and the install id is unique.
Remaining caveats: moisture scope has three disagreeing authorities, `get_sensors` advertises a per-focus multiplier it never returns, the 40-sensor cap counts expired records, and `quantity > 1` bypasses the duplicate-sensor guard; all were still open in the matching audit. No runtime probe was performed.
