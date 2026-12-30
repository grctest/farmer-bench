# Stage 3 — Advisory-only trap

**Stage verdict: Partially functional (separation is mostly honest; one dead helper and one missing advisory limiter).**
Evidence: source-verified.

## Caller map (non-test `src/`)

| Helper | Production callers | Classification | Result |
|---|---|---|---|
| `pestSettlementEconomics` (`pests.ts:852`) | `crop-completion-harvest.ts:1477` (harvest booking) | live settlement | pass |
| `pestTreatmentDecision` (`pests.ts:1097`) | `field-work-advisory.ts:184`, `info-economy.ts:825`, `observe-alerts.ts:4620`, `pestObservationAlerts` (`pests.ts:749`) | live decision / alerts | pass |
| `pestLossBand` (`pests.ts:1256`) | `pestSettlementEconomics`, `pestTreatmentDecision`, `observe-views.ts:4615` (advisory yield limiter) | live + advisory | pass (not sole settlement credit) |
| `pestDegreeDayPressure` (`pests.ts:1039`) | `field-work-advisory.ts:240` (forecast), `observe-alerts.ts:2499` (`pestForecastAlerts`), `observe-views.ts:4611` (advisory limiter) | advisory only | pass, but see SCL-06 |
| `pestAdvisoryPressure` (`pests.ts:1059`) | `field-work-advisory.ts:171` (`pestEpidemiologyAdvice`) | advisory | pass |
| `pestDailyGrowth` (`pests.ts:1186`) | **none** in `src/` and none in tests | dead advisory | SCL-08 (Low) |
| `projectResistanceTrajectory` (`pests.ts:1308`) | `observability.ts:3031` (`get_spray_stop_status` readout) | advisory | pass |

No advisory helper is used as the sole settlement authority: the harvested value factor is built from `sclerotiniaHarvestSettlement` (`crop-completion-harvest.ts:1283-1294`, grade/value), and the booked profile economics come from `pestSettlementEconomics` keyed by the persisted `settledPestProfileId`.

## The documented gap

`lat.md/precision-agronomy.md` says "Only `pestDegreeDayPressure` and `pestDailyGrowth` stay advisory" and that `pestEpidemiologyAdvice` is advisory. The first is accurate for `pestDegreeDayPressure`; the second is not: `pestDailyGrowth` has **zero** callers anywhere in `src/` or tests, so it is dead rather than advisory. `projectResistanceTrajectory` is correctly documented as hypothetical. `pestLossBand` now prices settlement through `pestSettlementEconomics` (matches the docs).

## Harvest-level advisory explain gap

`observe-views.ts#harvestExplainView` (`observe-views.ts:4528-4562`) computes the advisory disease block and the degree-day band limiter only for `['corn_rootworm', 'fusarium_head_blight']` (hardcoded list at `observe-views.ts:4602`) and only for `cropId === 'corn' | 'corn_early' | 'soybean'` for the `diseasePressure` block. A `dry_bean_sclerotinia` loss is therefore absent from the harvest explain output, even though the real loss is booked. Recorded as SCL-07.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `pestSettlementEconomics` reaches harvest | `crop-completion-harvest.ts:1477` | source-verified | pass |
| `pestObservationAlerts` reaches the observation tail | `observe-views.ts:7640` | source-verified | pass |
| `pestLossBand` prices settlement | `pests.ts:852-905`, `pests.ts:1256` | source-verified | pass |
| `pestDailyGrowth` is advisory-only | `pests.ts:1186` (no callers) | source-verified | gap SCL-08 |
| `projectResistanceTrajectory` unused for settlement | `observability.ts:3031` only | source-verified | pass |
| dry-bean sclerotinia limiter explained at harvest | `observe-views.ts:4602` excludes it | source-verified | gap SCL-07 |
