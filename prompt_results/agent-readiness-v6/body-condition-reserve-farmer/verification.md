# Verification — body-condition and reserve farmer

Current-source re-audit 2026-11-29 produced without executing the benchmark. Citations were re-checked against the current tree.

## Design / implementation-map documents read

`lat.md/nutrient-herd-detail.md`, `livestock-systems.md`, `livestock.md`, `crops.md`, `community-welfare.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test docs, `plans/` and `deferred/` excluded; no live model provider used.

## Source symbols re-verified

`tools/livestock/livestock.ts#livestockToolEntries`, `tools/registry/animal-care.ts#animalCareToolEntries`, `tools/registry/foundation.ts#foundationToolEntries#herdStatus`, `tools/registry-work-order-forage.ts#forageToolEntries`, `registry.ts#availableToolsForState#exportToolSchemas`, `input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry-types.ts#normalizeToolArgKeys`, `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool`, `engine/livestock-depth.ts#bodyConditionScore#bcsTrend`, `engine/livestock-reserves.ts#conditionScoreFromHealth#reserveCoverageDays#reserveQualityReport#NOMINAL_FEED_VALUE_CENTS_PER_KG#allocateSequentialShares#hungerTierForShare#thirstTierForShare#waterFreezeFraction#conditionDrift#dailyMortality#reserveAlerts`, `engine/livestock-tick-helpers.ts#herdSufficiency#settleMortality`, `engine/livestock-tick.ts#advanceHerdForTick`, `engine/livestock.ts#updateLivestock#createLivestockSystem`, `systems.ts#createStandardSystems`, `engine/forage.ts#setForageBudget#forageCoverDays#forageAlerts#advanceForageNight`, `engine/livestock-nutrition.ts#topUpWinterReserve`, `tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`, `observe.ts#buildObservation`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`, `state/invariants-livestock.ts#assertLivestock`, `state/invariants-extra.ts#assertForageState`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the scripted-year baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## Re-verification results

- **BC-02 open:** tier helpers consumed by realism per-head allocation only; standard `herdStatus` uses `reserveQualityReport` with no worst-tier/affected-head view.
- **BC-03 open:** cull value from weight + genetics only; no condition factor at sale.
- **BC-04 open:** no condition lens in `V6_PERSONA_LENS_IDS`.
- **BC-01 closed:** no `feed_livestock` tool/reference remains.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: tools/registry/foundation.ts#herdStatus block (290-320); tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead (122-147). New/relevant symbols: `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
