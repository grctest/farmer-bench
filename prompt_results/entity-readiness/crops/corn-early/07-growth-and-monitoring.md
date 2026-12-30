# 07 — Growth and monitoring

**Scope:** stage progression, GDD advancement, vernalization/photoperiod irrelevance, daily quality, and the observation surface for a lagging stand or approaching heat window.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | `createCropStand` opens a stand with GDD target | pass (`phenology.ts`) | source-verified |
| Effective | `gddForDay` accumulates Celsius GDD | pass (`phenology.ts:512`) | source-verified |
| Effective | `stageForGdd` / `stageForStandGdd` advance stages | pass (`phenology.ts`) | source-verified |
| Effective | `advanceStandDayWithClimate` runs per tick | pass (`phenology.ts:1263`) | source-verified |
| Effective | `effectiveGddForDay` / `photoperiodFactor` gating | pass (`phenology.ts:1198,1146`); corn is day-neutral so photoperiod is not limiting | source-verified |
| Effective | `vernalizationProgress` irrelevant for `corn_early` | pass — catalog `vernalization_included: false`, stand not marked vernalizing | committed-artifact + source-verified |
| Effective | `dailyQualityProduct` is stage-gated | pass (`phenology.ts:882`) | source-verified |
| Observable | `get_field_status` publishes population, stage, predicted flowering, stress | pass | source-verified |
| Observable | Frost-escape / next enabling tool published | pass — `frostEscapeProjectionFor`, `predictedFloweringDayFor` | source-verified |
| Observable | Replant decision for a lagging/crusted hybrid stand | **fail** — F-01 | source-verified |

## End-to-end trace

1. **Stand creation:** `createCropStand` records `cropId: 'corn_early'`, base 10 / upper 30 °C, and the 1,250 GDD catalog target (or 1,150 for `corn_early_95rm`).
2. **Daily advance:** the agronomy system calls `advanceStandDayWithClimate`, which derives GDD (`gddForDay`), gates it on trafficability/thermal window, applies `photoperiodFactor` (day-neutral for corn) and advances `stageForStandGdd`.
3. **Quality:** `dailyQualityProduct` folds that day's stress channels into the stand's cumulative quality; once mature, `shatterLossPct` begins accruing at Night.
4. **Monitoring:** `buildObservation` and `get_field_status` publish stage, GDD accrued/target, population, predicted flowering day, water/nitrogen stress, frost-escape margin and an enabling-tool hint.
5. **Failure visibility:** a lagging stand is observable, but the link from a thin stand to a replant decision is broken for `corn_early` (F-01).

## Stage verdict

**Functional (source-verified), with one monitoring-to-action gap (F-01).** The stand advances and is observable correctly; the agent can see stage, GDD, flowering and frost risk. No runtime probe was performed.
