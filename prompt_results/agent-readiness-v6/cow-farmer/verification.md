# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime probe was run (fixed-seed dispatcher probe is optional and was not
authorized for this pass).

## Source symbol anchors

All anchors named in the prompt (section 3/4 path lists plus the "Current
implementation notes" symbols) were checked for file presence, symbol presence,
export status and identifier occurrences across `src/`.

| Anchor | File | Symbol | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` | yes | yes | yes | 10 |
| `src/farmbench/engine/dairy-operations.ts#dairyTankTick` | yes | yes | yes | 3 |
| `src/farmbench/engine/dairy-operations.ts#shouldDryOff` | yes | yes | yes | 5 |
| `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` | yes | yes | yes | 7 |
| `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` | yes | yes | yes | 2 |
| `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY` | yes | yes | yes | 40 |
| `src/farmbench/engine/calibrated-livestock.ts#woodLactationYieldLbPerDay` | yes | yes | yes | 4 |
| `src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue` | yes | yes | yes | 13 |
| `src/farmbench/engine/livestock-breeding.ts#advanceGestation` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability` | yes | yes | yes | 2 |
| `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` | yes | yes | yes | 3 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-ration.ts#evaluateRation` | yes | yes | yes | 15 |
| `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` | yes | yes | yes | 19 |
| `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock-reserves.ts#dailyMortality` | yes | yes | yes | 4 |
| `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-management.ts#manureManagementStatus` | yes | yes | yes | 8 |
| `src/farmbench/engine/manure-management.ts#mmpCadenceStatus` | yes | yes | yes | 2 |
| `src/farmbench/engine/manure-application.ts#manureSetbackCheck` | yes | yes | yes | 10 |
| `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` | yes | yes | yes | 6 |
| `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/manure.ts#manureToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/state/manure-invariants.ts#assertManureApplicationRecords` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | yes | 9 |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/observe.ts#manureReadinessObservation` | yes | yes | no (internal) | 2 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/run-config.ts#resolveLivestockDetail` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-management.ts#SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` | yes | yes | yes | 3 |

Summary: 41 anchors checked, 0 missing; 1 internal (not exported) helper
(`manureReadinessObservation`).

## Cited source files

All cited `src/...` files exist (26 prompt-listed + additional traced files:
`registry-livestock.ts`, `registry-livestock-followups.ts`, `foundation.ts`,
`animal-care.ts`, `field-work.ts`, `compliance.ts`, `herd-health.ts`,
`herd-work.ts`, `market-rhythm.ts`, `inputs.ts`, `registry-work-order-forage.ts`,
`run-config.ts`, `lifecycle-drivers.ts`, `scenario-library.ts`).

## `lat.md` references

| Reference | Resolves |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/runner-scripts.md` | yes |
| `lat.md/validity-evidence.md` | yes |
| `lat.md/error-model.md` | yes |
| `lat.md/validity.md` | yes |

## Key source checks

| Check | Result | Evidence |
|---|---|---|
| `run-config.ts#resolveLivestockDetail` supports `herd|cohort|individual` | yes | source-verified |
| `applyRunConfigToState` applied on every run | yes | source-verified |
| `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` | `'disabled'` | source-verified |
| `dairyDryOffDue` = 245 (305-60) | yes | source-verified |
| `shouldDryOff` default = `CALIBRATED_DAIRY.dryPeriodDays` | yes | source-verified |
| `milk` catalog base price | 19 c/lb (matches Class III 18.5c) | source-verified |
| `manureReadinessObservation` wired into `buildObservation` | yes | source-verified |
| `get_dairy_status` advertised in `manage_dairy` | yes | source-verified |
| Fixed-seed cattle-only 365-day reference | **none** | source-verified gap (COW-01) |

## Runtime status

- Runtime behaviour: **not re-probed**. No dispatcher run was executed.
- All conclusions are `source-verified` or `committed-artifact`
  (`docs/reference/scripted-year-baseline.json`); no `runtime-probed` claim is made.

