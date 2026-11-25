# Verification — mineral-and-copper-safety farmer

## Documents and source read

- Prompt: `prompts/75-mineral-copper-safety-farmer.md` (full).
- Design docs: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md` (Observation and memory; Field and animals), `lat.md/tool-plumbing.md` (Livestock tools; Livestock action tables), `lat.md/tools.md`, `lat.md/navigation.md` inventory, `lat.md/tool-domains.md`, `lat.md/livestock-systems.md` (Nutrition and growth; Disease and health; Movement, processing, and reportables), `lat.md/nutrient-herd-detail.md` inventory, `lat.md/livestock.md`, `lat.md/compliance-trade.md` inventory, `lat.md/finance.md`, `lat.md/finance-night.md` inventory, `lat.md/scoring.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`; root `README.md` and `CHANGELOG.md`.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`; `src/farmbench/tools/input-schema-fallbacks.ts` and `input-schema-fallbacks.json`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts:1169,1387`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` (`mineralsFollowup` :483-661, `deficienciesFollowup` :686-722, action table :1055); `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (:385-484); `src/farmbench/tools/registry/w3-read-tools.ts#assessMineralStatusTool`, `#assessCopperRiskTool` (:445-549); `src/farmbench/tools/registry/animal-care.ts:519,567`; `src/farmbench/tools/registry/foundation.ts#herdStatus` (:311-320); `src/farmbench/engine/livestock-nutrition.ts` (`applyMineralTick`, `mineralStatus`, `supplementMinerals`, `setMineralDeficiencies`, `mineralBalancingDose`, `mineralBalanceReport`, `deficiencySeverity`, `assessCopperPoisoning`, `assessCopperRisk`, `applyCopperPoisoning`, `COPPER_TOXICITY_WITHDRAWAL_DAYS`, `COPPER_DOSING_PER_HEAD_CAP`, `copperWithdrawalUntilDay`); `src/farmbench/engine/livestock-tick.ts:238,852`; `src/farmbench/engine/livestock-tick-helpers.ts:268-274`; `src/farmbench/engine/livestock-ration.ts#assessFeedHazard`; `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`, `#withdrawalTicksRemaining`; `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`, `#bcsTrend`; `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `#dailyMortality`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/observe-alerts.ts:1247,1357`; `src/farmbench/engine/observe.ts#buildObservation`, `observe-views.ts`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `invariants-livestock.ts`.

## Evidence classes used

- **source-verified** for registry, schema, dispatcher, handler, mineral, copper, gate, hazard, observation, ledger and invariant claims.
- **committed-artifact** for published reference-year profitability flags.
- **historical** for prior `agent-readiness*/` material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, fixed-seed dispatcher probes, runtime probes or live providers were executed. No seed, ruleset, opening scenario or livestock-detail level was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check MN-01 and MN-02 before treating them as open.
- Flag-clearance economics, copper toxicity outcomes and second dosing cycles remain unresolved without a runtime run.
- `nutrient-herd-detail.md`, `finance-night.md` and `compliance-trade.md` were consulted as context only; all substantive claims cite source symbols.
