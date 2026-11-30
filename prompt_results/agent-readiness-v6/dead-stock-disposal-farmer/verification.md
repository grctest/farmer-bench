# Verification — dead-stock and disposal farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` on 2026-11-29 (HEAD `b170effb`); all stage claims use this class.
- **committed-artifact**: lens `47-deadstock-versus-cull-farmer` in `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (seed 3, metric nav, delta 605000); dated evidence, not proof of today's runtime.
- **historical**: prior DS-01/DS-02 used only as leads; explicitly resolved.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or fixed-seed probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; rulesets `standard` and `realism_v1` tested separately (compounding gate at `livestock-husbandry.ts:1496-1497`); opening: default benchmark livestock opening with mortality-capable herds; horizon 365 days, four-phase clock. No probe executed.

## Dispatcher / shared-infrastructure chain (source-verified)

`TOOL_REGISTRY` `tools/registry.ts:579` → `providerVisibleTools:741` / `exportToolSchemas:807` → `availableToolsForState:715` → `validateToolArgs` `runner/tool-validation.ts:43` / `normalizeToolArgKeys` `tools/registry-types.ts:357` → `invokeTool` `runner/dispatcher.ts:901` / `invokeToolCore:985` → handler → engine → `buildObservation` `engine/observe.ts:2702` → `postLedgerEntry` `engine/ledger.ts:141` → `scoreFarmRun` `engine/scoring.ts:968` → `assertStateInvariants` `engine/state/invariants.ts:115`.

## Symbols directly confirmed present

`predationToolEntries` (`tools/registry/predation.ts:23`), `animalCareToolEntries` (`:1897`), `operationsToolEntries` (`tools/registry/operations.ts:72`); `disposalClock:1334`, `staleDisposalClock:1425`, `LATE_DISPOSAL_FINE_CENTS:1327`, `disposalCompoundCharge:1464`, `DISPOSAL_COMPOUND_CAP_CENTS:1407`, `DISPOSAL_COMPOUND_PATHOGEN:1413`, `advanceDisposalCompounding:1490` (`engine/livestock-husbandry.ts`); `disposalCompoundingNight:47` (`engine/finance/lifecycle-night.ts`), caller `finance-system.ts:136`; `DISPOSAL_METHODS:130`, `chooseDisposalMethod:519`, `predationIntroductionMultiplier:718`, `advancePredationNight:595` (`engine/predation.ts`); `pairedDisposalClear:561`, `recordDisposalCareTask:583` (`engine/care.ts`); `deadStockDeadlineHours:239`, `deadStockCompliance:252`, `noticeFineCents:291`, `WASTE_DUTY_REGULATIONS:552`, `wasteDutyCostCents:142`, `pollutionLiabilityCents:656`, `SPILL_RESPONSE_HOURS:45`, `sampleWasteDutiesForInspection:622`, `wasteInspectionOutcome:687` (`engine/waste-system.ts`); disposal observation `observe.ts:1574-1584`, `observe-views.ts:609-640`.

## Repo-wide caller searches performed

`wasteInspectionOutcome` → sole caller `automation.ts:320` (grounds DS-04). `recordDisposalCareTask` → `predation.ts:542` (resolves prior DS-01). `disposal` observation slice → `observe.ts:1574-1584` built at `observe-views.ts:609-640` (resolves prior DS-02). `disposalCompoundingNight` → `finance-system.ts:136` (live Night caller confirmed).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/livestock-husbandry.ts#advanceDisposalCompounding (1574-1577 gate); tools/registry/animal-care.ts (609 renderer→render). New/relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`.
Changed files: `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/waste-system.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/tools/registry/animal-care.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
