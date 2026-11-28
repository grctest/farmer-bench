# Verification — dead-stock and disposal farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` symbol on 2026-11-28; all stage claims use this class.
- **committed-artifact**: `README.md:3`, `docs/reference/scripted-year-baseline.json#lensCounterfactuals` lens 47; dated evidence, not proof of today's runtime.
- **historical**: prior DS-01/DS-02 used only as leads; explicitly resolved below.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or fixed-seed probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; rulesets `standard` and `realism_v1` tested separately (compounding gate); opening: default benchmark livestock opening with mortality-capable herds; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`predationToolEntries`, `animalCareToolEntries`, `operationsToolEntries`; `TOOL_REGISTRY`/`availableToolsForState:714`/`exportToolSchemas:802` (`tools/registry.ts`); `validateToolArgs` (`runner/tool-validation.ts:39`); `invokeTool:835` (`runner/dispatcher.ts`); `normalizeToolArgKeys` (`tools/registry-types.ts:325`); `disposalClock`, `staleDisposalClock:1425`, `LATE_DISPOSAL_FINE_CENTS`, `disposalCompoundCharge`, `DISPOSAL_COMPOUND_CAP_CENTS`, `DISPOSAL_COMPOUND_PATHOGEN`, `advanceDisposalCompounding:1490` (`engine/livestock-husbandry.ts`); `disposalCompoundingNight:47` (`engine/finance/lifecycle-night.ts`), `finance-system.ts:136`; `DISPOSAL_METHODS:130`, `chooseDisposalMethod:519`, `predationIntroductionMultiplier:416`, `advancePredationNight` (`engine/predation.ts`); `pairedDisposalClear:561`, `recordDisposalCareTask:583` (`engine/care.ts`); `deadStockDeadlineHours`, `WASTE_DUTY_REGULATIONS`, `sampleWasteDutiesForInspection:622`, `wasteInspectionOutcome:687` (`engine/waste-system.ts`), `automation.ts:320`; disposal observation `observe.ts:1524-1532`, `observe-views.ts:885-916`.

## Repo-wide caller searches performed

`wasteInspectionOutcome` → sole caller `automation.ts:320` (grounds DS-04). `recordDisposalCareTask` → `predation.ts:542` (resolves prior DS-01). `disposal` observation slice → `observe.ts:1524-1532` built at `observe-views.ts:885-916` (resolves prior DS-02). `disposalCompoundingNight` → `finance-system.ts:136` (live Night caller confirmed).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.
