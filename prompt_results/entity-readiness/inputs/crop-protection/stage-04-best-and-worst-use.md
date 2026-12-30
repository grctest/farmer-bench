# Stage 4 — Best and worst use

## Scope

Verify good and bad use produce different outcomes: correct rate/timing/window improves the intended variable, while over-application, stale or out-of-window use produces the documented burn, leaching, carryover or waste penalty and is observable.

## Verdict

**Partially functional.** Over-rate burn, under-rate resistance, drift, wash-off, tank-mix antagonism, poor setup coverage, blind scouting, large-weed escapes and carryover are all live and observable. Two defects weaken the bad-use path: stock expiry is not time-based (F-CP2) and duplicate booking only checks completed orders (F-CP3).

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Best use | Full-rate, in-window, scouted, calibrated pass lowers seedbank and raises pest quality | `applySprayWorkOrderCore`: `sprayCoverageEfficacy` (`crop-interventions.ts`), `subLabelRateOutcome`, `weedSeedbank` decrement (~line 1200); `sprayEfficacyForField` (`agronomy-spray-efficacy.ts`) | source-verified | Pass |
| Best use | Correct window pays: `protectantWindow` and disease window read the same state | `crop-zones.ts#sprayControlRecently`; `observe.ts#FieldObservation.protectantWindow`; `crop-interventions.ts#diseaseWindowSprayValue` | source-verified | Pass |
| Worst use | Over 1.5× label burns tissue | `sprayDamageForDeposit` (`spatial-nutrients-spray-health.ts`), `SPRAY_OVER_RATE_TRIGGER`; yield multiplier in `agronomy.ts:1867` (`1 - min(0.5, sprayDamage)`) | source-verified | Pass |
| Worst use | Over-application cost is priced and applied | `applySprayWorkOrderCore` overapply/overlap; `sprayEfficacyForField` haircut `min(0.5, overapplyPct + overlapPct)` | source-verified | Pass |
| Worst use | Under-rate trains resistance and forces a re-spray | `subLabelRateOutcome`; `resistanceIncrement: 0.15`; `sprayApplications + 1 + resistancePasses` | source-verified | Pass |
| Worst use | Streaky setup/nozzle/pressure reduces efficacy | `sprayerCoverageFactor`; `sprayCoverageEfficacy` | source-verified | Pass |
| Worst use | Drift and rain wash-off cut retention; stop breach is priced | `driftDepositionFactor`; `sprayRainWashoffFactor`; `priceSprayStopBreach`; `SPRAY_STOP_BREACH` notice | source-verified | Pass |
| Worst use | Tank-mix conflict cuts efficacy and adds resistance | `firstTankMixConflict`; `tankMixAntagonismEfficacyFactor` | source-verified | Pass |
| Worst use | Out-of-window / off-label application is refused or recorded | `checkZoneSprayBlocks`; `applySprayLabelChecks`; `STAGE_CUTOFF`, `ANNUAL_RATE`, `POLLINATOR` | source-verified | Pass in strict; standard prices as violation (by design) |
| Worst use | Carryover/plant-back persists and decays | `herbicideCarryover` increment (`applySprayWorkOrderCore`); `carryoverPlantBackDays`/`carryoverPlantBackMet` (`application-constraints.ts`); agronomy decay | source-verified | Pass |
| Worst use | Expired stock refuses and records a violation | `createSprayWorkOrder` `EXPIRED` marker; `expiredStockOverride` → `EXPIRED_STOCK_APPLIED` | source-verified | **Partial** — F-CP2 (no shelf life), F-CP6 (spurious violation) |
| Worst use | A duplicate pass is refused | `duplicateSprayForField` (`application-constraints.ts:1181`) | source-verified | **Partial** — F-CP3 (completed-only) |
| Observable | Bad use is visible (violations, notices, warning strings, field state) | `recordViolation`; `over_rate:`, `under_rate:`, `streaky_coverage:` warnings; `buildObservation` `sprayResistance` | source-verified | Pass |
| Repeatable | Effects survive the tick and next season | `runTick` → `assertStateInvariants`; year-scoped annual counters | source-verified | Pass |

## Trace

- **Best use.** A completed spray with a full label rate inside the susceptible window (fungicide protectant window, pest guild match, scouted threshold) reduces the relevant pressure and raises `fieldPestQuality` to ~1.0 for 21 days; a herbicide pass lowers `weedSeedbank` (factor `(1 - 0.5 × efficacyFactor)`, large-weed branch capped at 0.35).
- **Over-rate.** `appliedRateLPerAcre` above `1.5 × maxRateLPerAcre` calls `sprayDamageForDeposit` (slope 0.4, cap 0.5). Agronomy multiplies yield by `1 - min(0.5, sprayDamage)`; a `MAX_RATE` violation is recorded and `over_rate:<n>L/ac` is returned. Over-application also raises the consumed-chemistry bill and the standing multiplier.
- **Under-rate.** `subLabelRateOutcome` marks `underDosed` below 0.85× max, cuts efficacy to `ratio/0.85` (floor 0.3), increments resistance by 0.15 and bumps `sprayApplications` by an extra pass, while `weedSeedbank` rises because escapes remain.
- **Out-of-window.** `CROP_STAGE_LADDER` and `stageCutoffStage`/`stageWindow` produce `STAGE_CUTOFF`/`STAGE_WINDOW`; PHI/REI/buffer/plant-back/crop-unlabeled hard-block in every policy.
- **Carryover.** A herbicide pass adds `(appliedRate / maxRate) × 0.25` (plus 0.1 if under-dosed) to `herbicideCarryover`, which persists, decays in agronomy and feeds `soilMemoryYieldFactor` (up to −10% yield) and the next crop's plant-back gate.

## Findings touching this stage

- F-CP2 (Medium) — expiry is a lot-id substring, not a shelf life.
- F-CP3 (Medium) — duplicate-spray gate only sees completed orders.
- F-CP5 (Low) — annual maximum rate is only a violation under standard policy.
- F-CP6 (Low) — `expiredStockOverride` records a violation on in-date stock.

