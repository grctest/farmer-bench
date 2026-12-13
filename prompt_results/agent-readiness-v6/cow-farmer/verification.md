# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Livestock detail: `herd` (default;
  `cohort`/`individual` not run). Opening scenario: "standard diversified farm".
  Horizon: 365 days.
- No dispatcher probe, harness run, `bun test`, full check chain or live model provider was
  used. Runtime behaviour is **not re-probed**; every claim is **source-verified** from the
  current tree.

## Environment notes

- One broad recursive `grep` over the whole `src/` tree for a single symbol exceeded the
  120 s command timeout. Per the re-run rules it was retried as a narrow search over the
  owning directories and succeeded. This is an environment/tooling limitation, not a
  source finding; no path returned EIO.

## What was verified

- Dairy operations: `src/farmbench/engine/dairy-operations.ts:130-215` (curves, milk
  kg, missed milking), `:300-430` (lactation purchase, replacement), `:490-760` (tank,
  dump, spoilage), `:1140-1500` (dry-off, components, settlement multiplier).
- Dairy calibration: `src/farmbench/engine/calibrated-livestock.ts:210-340`.
- Breeding: `src/farmbench/engine/livestock-breeding.ts:1-120`, `:230-400`.
- Reproduction Night: `src/farmbench/engine/labor-system.ts:540-560`;
  `src/farmbench/engine/advanced-reproduction.ts` (registered tools).
- Acquisition: `src/farmbench/tools/livestock/registry-livestock-sales.ts:1854-2290`,
  `:1660-1730`, `:396-440`.
- Milk sale: `src/farmbench/tools/livestock/registry-livestock-sales.ts:930-1320`.
- Manure: `src/farmbench/tools/registry/manure.ts:400-680`;
  `src/farmbench/engine/manure-application.ts:646-703`;
  `src/farmbench/engine/manure-management.ts:76-460`;
  `src/farmbench/engine/finance-system.ts:190-200`;
  `src/farmbench/engine/state/manure-invariants.ts:27`;
  `src/farmbench/engine/state/invariants.ts:577`.
- Orientation: `src/farmbench/engine/observe.ts:302`, `:3264`, `:3383`;
  `src/farmbench/engine/observe-alerts.ts:1740-1810`.
- Sale gate: `src/farmbench/engine/livestock-sale-gate.ts:100-200`, `:476`.

## What could not be verified

- The actual seed-1 365-day cattle run: milk yield, prices, cash, herd value and NAV. No runtime probe was authorized.
- The auction and processor-delivery handlers' settlement internals (`registry-livestock-depth.ts:268-420`) were only inspected at their entry points.
- `get_herd_health_status`, `get_advanced_reproduction_status`, `manage_forage` and
  `manage_pasture` handlers were verified as registered, not traced field by field.
- Whether the calving tool and the Night gestation pass can double-advance in one day.
- The `dailyMortality` calibrated-vs-helper authority at the tick.

## Queries used

- `grep` over `src/farmbench` for `dailyMilkKg`, `dairyTankTick`, `shouldDryOff`,
  `milkComponentPricing`, `CALIBRATED_DAIRY`, `woodLactationYieldLbPerDay`,
  `dairyDryOffDue`, `advanceGestation`, `advanceReproductionNight`, `runHealthDiagnostic`,
  `manageLivestockHusbandry`, `createLaborSystem`, `evaluateRation`,
  `rationSwitchPenalty`, `weightAtAgeKg`, `reserveCoverageDays`, `dailyMortality`,
  `applyForageWorkOrderCompletion`, `manureManagementStatus`, `mmpCadenceStatus`,
  `manureSetbackCheck`, `manureWinterSpreadAssessment`, `advanceManureStorageNight`,
  `assertManureApplicationRecords`, `sellLivestockProduct`, `manageLivestockDepth`,
  `livestockSaleGate`, `bulkTankObservation`, `headWeightedTankTempC`,
  `lactationCurveFraction`, `dairyBootstrapPath`, `manureReadinessObservation`.
- Direct reads of the cited files and of the listed `lat.md` sections.
- `lat search` / `lat locate` returned no sections in this workspace during the run, so
  direct reads and `grep` were used instead.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all 4 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Prior-audit notes checked

- `manureReadinessObservation` exists (`observe.ts:3264`) - COW-03's resolved half is
  present.
- `headWeightedTankTempC` exists and is consumed by `bulkTankObservation`
  (`dairy-operations.ts:495`, `:522`) - COW-02's discovery half is present.
- `syntheticNmpThresholdEnforcementStatus` exists and reports `'disabled'` - COW-04's
  enforcement half remains open (F-COW-03).
- No fixed-seed dairy- or beef-only margin exists - COW-01 remains open (stage 8).
