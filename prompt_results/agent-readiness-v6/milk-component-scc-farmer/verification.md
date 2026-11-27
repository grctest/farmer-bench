# Verification — milk-component and SCC farmer

## Documents and source read

- Prompt: `prompts/71-milk-component-scc-farmer.md` (full).
- Design docs: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md` inventory, `lat.md/tool-domains.md`, `lat.md/livestock.md` (Dairy and processing), `lat.md/livestock-systems.md` (Preventive herd health; Disease and health; Nutrition and growth), `lat.md/compliance-trade.md` inventory, `lat.md/marketing-channels.md` inventory, `lat.md/finance.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/scoring.md`; root `README.md` and `CHANGELOG.md`.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`; `src/farmbench/tools/input-schema-fallbacks.ts` and `input-schema-fallbacks.json`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts:1169,1387`; `src/farmbench/tools/registry/foundation.ts#herdStatus`; `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (:1252-1372); `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (:690-895), `#resolveProductUnitDraw` (:230-277); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (:189-946), `#PRODUCT_PRICE_ARGS`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#dryOffLivestock` (:106-179); `src/farmbench/engine/dairy-operations.ts` (`dailyMilkKg`, `lactationCurveFraction`, `missedMilkingFactor`, `dairyTankTick`, `nextTankTempC`, `tankDumpShare`, `tankDumpNotice`, `milkAndBlock`, `deriveMilkComponents`, `milkSettlementMultiplier`, `milkSettlementValueCents`, `milkSpoilageShare`, `dryOffEconomics`, `shouldDryOff`, `milkGrade`); `src/farmbench/engine/herd-health-programme.ts` (`HEALTH_TASKS`, `scheduleHealthProgramme`, `runHealthDiagnostic`, `taskIsDue`, `dueHealthTasks`); `src/farmbench/engine/livestock-tick.ts:925-1083`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts:1023-1040`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Evidence classes used

- **source-verified** for registry, schema, dispatcher, handler, dairy-operations, diagnostic, cold-chain, sale-gate, ledger and invariant claims.
- **committed-artifact** for published reference-year profitability flags.
- **historical** for prior audit material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, fixed-seed dispatcher probes, runtime probes or live providers were executed. No seed, ruleset, opening scenario or livestock-detail level was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check MC-01 through MC-04 before treating them as open.
- Component/SCC premium realization, repeated-diagnostic cash impact and full-season cold-chain economics remain unresolved without a runtime run.
- `lat.md/compliance-trade.md` and `lat.md/marketing-channels.md` were consulted as inventory/context only; no claim is based on them alone.
