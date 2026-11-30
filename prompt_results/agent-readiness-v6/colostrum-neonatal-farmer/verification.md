# Verification — colostrum-and-neonatal farmer

Current-source re-audit 2026-11-29 produced without executing the benchmark. Citations were re-checked against the current tree.

## Design / implementation-map documents read

`lat.md/livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `compliance-trade.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test docs, `plans/` and `deferred/` excluded; no live model provider used.

## Source symbols re-verified

`tools/livestock/livestock.ts#livestockToolEntries`, `tools/registry/foundation.ts#foundationToolEntries#give_colostrum`, `tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups#colostrumFollowup`, `tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`, `registry.ts#TOOL_REGISTRY#exportToolSchemas`, `input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry-types.ts#normalizeToolArgKeys`, `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool`, `engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS#colostrumStatus#giveColostrum#recordHerdBirth#colostrumMortalityInputs#mineralBalancingDose#applyMineralTick#assessCopperPoisoning#applyCopperPoisoning#COPPER_TOXICITY_WITHDRAWAL_DAYS#resetColostrumForYear`, `engine/livestock-husbandry.ts#dystociaAtCalving`, `engine/livestock-ration.ts#dystociaRisk`, `engine/livestock-breeding.ts#advanceGestation#advanceHerdGestation`, `engine/livestock-tick.ts#advanceHerdForTick`, `engine/livestock-tick-helpers.ts#herdSufficiency`, `engine/livestock-health.ts#recordTreatment#withdrawalTicksRemaining`, `engine/food-safety.ts#matchingWithdrawalActive`, `engine/livestock-sale-gate.ts#livestockSaleGate`, `observe.ts#buildObservation`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`, `state/invariants-livestock.ts#assertLivestock`, `state/invariants-extra.ts#assertExpansionState`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the scripted-year baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## Re-verification results

- **CN-D open:** `colostrumFollowup` mutates reserve/fed/missed counts and writes a chain-audit record but posts no ledger and consumes no lot.
- **CN-G open:** no neonatal lens in `V6_PERSONA_LENS_IDS`.
- **CN-A/B/C/E/F closed:** window math, state-derived minerals, copper withdrawal, dam-side dystocia and weaned-head accounting are present.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/livestock-nutrition.ts#giveColostrum (no ledger/replacer lot). New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
