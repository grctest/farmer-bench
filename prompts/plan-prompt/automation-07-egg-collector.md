# Prompt: egg collector (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `egg_collector` automation asset (3,200,000¢ capital, 200,000¢/yr service, 2 kW, 1.25 h/day saved, 200-head minimum, `overnight_work_continuation` rule)**. The question is whether **one collector** is simulated end to end: purchase and flock-size gate, rule binding, powered Night execution, the real 0.08 dozen/head egg lot, condition decay, service, observation and NAV.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/scheduler.md` — Standing night automations; Capital automation; `no_execution_seam`.
- `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/community-welfare.md` — Power, frost, water and herd seams the assets serve.
- `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, `lat.md/finance-night.md` — Capital, NAV and Night posting.
- `lat.md/environmental-systems.md` — Storm outage and infrastructure integration.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Operations tools and schemas.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for egg collector is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season with an egg collector on a 200+ layer flock. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent buys and binds the collector, keeps power and service, collects a graded egg lot overnight and verifies inventory. The collector is capital and execution state, not a poultry strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for egg collector

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these automation asset-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and profile.** The asset is `egg_collector` (Egg collector): 3,200,000¢ capital, 200,000¢/yr maintenance, 2 kW, 1.25 h/day saved, 0.5 h/day still required, minimum scale 200 head, rule kind `overnight_work_continuation`. Verify `AUTOMATION_ASSET_KINDS`/`AUTOMATION_ASSET_PROFILES` load `egg_collector`, `MAX_AUTOMATION_ASSETS = 20`, `scaleFor` counts head/acres from persisted state, and `get_automation_status` exposes condition, due service and load. Check every number is profile-derived, not caller-supplied.

2. **Purchase and scale gate.** Trace `buyAutomationAsset`: it must reject `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED` and `INSUFFICIENT_FUNDS`, mint id `AUTO-ASSET-<n>`, post `equipment`/`cash` once, and (where applicable) call `installGenerator`. Verify the minimum 200 head is computed from real herd/field state and that a failed purchase posts nothing.

3. **Rule setup and enabling tools.** Verify `set_automation` with `AUTOMATION_RULE_KINDS` (`irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking`) and `assetForRule` bind `egg_collector` to its rule `overnight_work_continuation`, that an unbound rule is reported as an intent, and that the agent is told the exact enabling tool to buy/service the matching asset.

4. **Night execution and the advisory trap.** Verify `runNightAutomations` (default seed `'farmbench'`) calls the rule only when a serviced, powered asset exists; otherwise it must emit `no_execution_seam` with `AUTOMATION_RULE_ADVISORY` and change no state. Confirm an advisory-only rule is not silently counted as a working loop.

5. **Effect on persisted state.** Verify `applyAutomationEffect` executes the `egg_collector` branch: eggs are collected at `AUTO_EGG_DOZENS_PER_HEAD = 0.08` dozen/head into a real lot. The effect must mutate real inventory, herd, lot, condition or field state (or, for `security_camera`/`generator_auto_transfer`, be honestly reported as notice-only with an indirect seam such as `theftDeterrenceFactor`), not just publish a message.

6. **Condition decay and service.** Verify `useAutomationAsset` decrements condition by 1 per executed night and returns undefined when worn out, `serviceAutomationAsset` restores to 100 at `automationRepairCostCents` (annual maintenance × condition restored, so at most `200,000`¢), `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives an alert, and that a worn-out asset stops executing until serviced.

7. **Power and load.** Verify `automationLoadKw`, `automationLoadWithinBackup`, `generatorUsable` and `powerAvailable` gate `2` kW against the grid or generator, that a grid outage with insufficient backup returns `power_unavailable`, and that the agent can see the load and the next enabling tool (`buy_automation`, `service_automation`, `report_grid_outage`).

8. **Interaction with the enterprise it serves.** The collector competes with layer housing, labour and egg grading; Run a control Night with no asset, no power and no input; state must be unchanged. Then confirm a named downstream read consumes the persisted delta (for a feeder, inventory −2 kg/head against a herd feed reserve +2 kg/head; for a milker, `missedMilkings:0` and `lastMilkDay`) and that a failed or unpowered `egg_collector` does not leave the enterprise silently unserved.

9. **Observation and alerts.** Verify `get_automation_status`, `get_power_status`, `buildObservation` and the condition/service alerts disclose `egg_collector`'s condition, load, rule, last execution and next tool. Note that `automation-assets.ts#automationServiceObservation`/`#automationAssetConditionAlerts` and `power-system.ts#lowGeneratorReserveAlert` appear to have test-only callers; confirm or refute from source.

10. **NAV, resale and repeatability.** Verify the asset's capital and maintenance appear once in equipment NAV and cash, that it is not double-counted with the structure or power buckets, and that a second season shows persisted condition, service due and rule binding.

11. **Failure modes and recovery.** Enumerate scale-not-met, cap-exceeded, insufficient cash, unbound or advisory rule, no power, worn-out condition, a failed Night execution and a duplicate purchase. Verify each rejection is specific, non-destructive and leaves an actionable path, and that no failed automation mints inventory or cash.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year for `egg_collector` through 3,200,000¢ capital, 200,000¢ service, power and the labour it saves (1.25 h/day), against the real effect it produces. Repeat a second season to prove condition and rule persistence and `assertStateInvariants` holds. Report technical support and economic viability separately; a standing rule with no executed effect is not profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS`, `#AUTOMATION_ASSET_PROFILES`, `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS`, `#scaleFor`, `#buyAutomationAsset` — that `egg_collector` is a bounded, purchasable, scale-gated capital asset.
- `src/farmbench/engine/automation-assets.ts#useAutomationAsset`, `#serviceAutomationAsset`, `#automationLoadKw`, `#automationLoadWithinBackup`, `#assetForRule` — that condition, service and power gates are live with exact constants.
- `src/farmbench/engine/automation.ts#runNightAutomations`, `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` — that the `egg_collector` branch actually executes at Night and changes real state, or is honestly reported as advisory/notice-only.
- `src/farmbench/engine/power-system.ts#powerAvailable`, `#generatorUsable`, `#advancePowerNight`, `src/farmbench/tools/registry/operations.ts#buyAutomationAsset` — that power gating and the exposed tools agree and settle once.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that automation state, observation and cash survive the tick and year boundary.

## 5. Scope guardrails

Keep scope on the single `egg_collector` asset and the rule it serves. Audit herds, fields, storage, bins, power and security only where a `egg_collector` action directly depends on them. A rule recorded as `AUTOMATION_RULE_ADVISORY`/`no_execution_seam` is a documented gap to surface, not a pass; likewise notice-only effects for camera and generator must be reported honestly.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/automation/egg-collector/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN` now derives from the products catalog (with a 320c fallback) and is consumed at `src/farmbench/engine/automation-effects.ts#autoEggCollection` and by `src/farmbench/engine/species-husbandry.ts`; `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` is live; `src/farmbench/engine/automation-profiles.ts` owns `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES` and `AUTOMATION_POWER_KW` (re-exported by `automation-assets.ts`).
Changed files: `src/farmbench/engine/automation-effects.ts`, `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/automation-assets.ts`, `src/farmbench/tools/registry/operations.ts`.
Resolved (verified in current source; do not re-report as open):
- E-F1 (egg lot value hard-codes 320c/dozen) is resolved: the constant now reads the catalog `eggs`/`dozen` price before falling back.
- A-F1 (`generatedKwh` schema), A-F2 (worn-out alert enabling tool) and A-F3 (no resale path) are all resolved in current source; the worn-out condition alert names `service_automation`.
- The live collector effect collects eggs from persisted flock state and values dozens through the shared constant.
Remaining caveat: no High or Critical finding remains verified open for this entity; no runtime probe was performed, so keep the evidence class source-verified.
