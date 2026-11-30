# Verification — conception-to-weaning farmer audit (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## What was done

- Direct reads of the prompt, non-test `lat.md/*.md` (incl. `livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md` and `CHANGELOG.md` — **source-verified / committed-artifact**.
- Source reads/symbol searches for every prompt section-4 symbol: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `livestockToolEntries`, `manageLivestock`, `manageLivestockHusbandry`, `breedLivestock`, `assistBirthLivestock`, `conceptionProbability`, `dystociaRisk`, `advancedReproductionToolEntries`, `SYNC_PROTOCOLS`, `scheduleSyncProtocol`, `advanceReproductionNight`, `BREEDING_WINDOWS`, `advanceGestation`, `advanceHerdGestation`, `advanceHerdForTick`, `dystociaAtCalving`, `damSideDystociaRisk`, `foundationToolEntries`, `manageLivestockFollowups`, `COLOSTRUM_WINDOW_DAYS`, `colostrumStatus`, `giveColostrum`, `colostrumMortalityInputs`, `mineralBalancingDose`, `assessCopperPoisoning`, `bodyConditionScore`, `bcsTrend`, `weightAtAgeKg`, `herdSufficiency`, `dailyMortality`, `createLivestockSystem`, `mortalityCheck`, `livestockSaleGate`, `sellLivestock`, `sellLivestockProduct`, `marketsToolEntries`, `buildObservation`, `noticeEnablingTool`, `livestockNavValueCents`, `scoreFarmRun`, `assertStateInvariants`, `assertLivestock` — **source-verified**.
- Direct listing of `src/farmbench/engine/` confirmed three scratch files remain (down from five) — **source-verified**. Counterfactual `v6-weaned-calf-premium-farmer` (`runner/lifecycle-drivers-environmental.ts:1595-1599`) — **committed-artifact**. Prior v6 folder used only as **historical** lead.

## What was NOT done

- No `bun test`, full check chain, CLI command or scripted driver run.
- No fixed-seed public-dispatcher probe (no operator authorization) — runtime **not runtime-probed**; no runtime success claimed.
- No live model provider invoked.
- No source, test, config, catalog, `lat.md/`, prompt, golden or reference artifact modified.

## Evidence-class legend

- **source-verified** — read directly from current `src/`/`lat.md/` on 2026-11-29.
- **committed-artifact** — checked-in CHANGELOG/reference artifact (dated evidence).
- **runtime-probed** — reserved; not used.
- **historical** — prior report, used only as a lead.

## Finding-status changes versus the prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| C-01 mortalityCheck stub | still open | source-verified |
| C-02 parturition forecast-only | still partially closed (label added) | source-verified |
| C-03 caller gestationDays | still open | source-verified |
| C-04 scratch files | further partially closed (5 → 3) | source-verified |

No `lat.md/` changes were made, so `lat check` was not run. No files outside the eight assigned folders were modified.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/livestock.ts#mortalityCheck (172) and engine/livestock-tick.ts:3 stub comment; live path engine/livestock-tick.ts#dailyMortality/#colostrumMortalityInputs. New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/observe-views.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
