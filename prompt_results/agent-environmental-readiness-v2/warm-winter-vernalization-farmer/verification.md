# Verification - warm-winter vernalization

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days, farm restricted to a chilling-dependent winter crop. Runtime **not re-probed** (no dispatcher probe; no `bun test`, check chain, model provider or lat CLI). Claims are source-verified (file:line) or arithmetic on source constants.

## What was verified

- Chilling accrual: `chillingHoursSincePlanting` (`src/farmbench/engine/agronomy.ts:1096-1117`), `CHILLING_SOIL_TEMP_C` (`:1074`), Night delta (`:1996-2003`).
- Persisted counter: `vernalizationHours` write (`src/farmbench/engine/phenology.ts:664-670`).
- Gate: `effectiveGddForDay` (`phenology.ts:1064-1101`), `stageForStandGdd` (`:588-613`), `vernalizationProgress`/`vernalizationSatisfied` (`:979-1008`).
- Harvest consequence: `registry-work-order-harvest.ts:270-289` requires `mature`.
- Observability: `vernalizationReadout` (`observe-views.ts:538-554`, used at `:722,2488`) and the observability projection (`tools/registry/observability.ts:1001-1035`).
- Planting haircut: `timing-curves.ts:326-328,381-389`.
- Recovery: `terminate_crop` (`tools/registry/field-work.ts:558`, `tools/registry.ts:308`), stand removal (`engine/crop-completion.ts:1703`).
- Prompt-listed symbols exist: `VERNALIZATION_REQUIRED_CHILLING_HOURS` (`phenology.ts:134`), `stageForStandGdd` (`phenology.ts:588`), `solarGddModifier` (`phenology.ts:1103`).

## What was not verified

- No runtime: the actual warm-winter trajectory, stage stall and replant cash for seed 42 are not re-probed.
- The prompt's matching audit at `prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/findings-and-fixes.md` did not exist before this run (the parent had no warm-winter directory), so it is a **stale reference** [Low].
- The prompt's caveat "field status omits accumulated hours/requirement" is **not correct in the current source**: `vernalizationReadout` publishes hours, required hours, shortfall and basis, and the observability projection publishes progress/satisfied. Reported as stale, not as a finding.

## Queries used

```
rg -n "chillingHoursSincePlanting|WINTER_WHEAT_CHILLING_HOURS|vernalizationProgress|vernalizationSatisfied|VERNALIZATION_REQUIRED_CHILLING_HOURS|stageForStandGdd|winterSurvival|winterKill" src/farmbench
rg -n "vernalizationHoursDelta|vernalizationHours|CHILLING_SOIL_TEMP_C" src/farmbench
rg -n "mature|harvestReady|readyForHarvest" src/farmbench/tools/registry-work-order-harvest.ts
rg -n "terminate_crop" src/farmbench/tools
```

Scoped to `src/farmbench` with include filters; long `lat.md` lines were read in full with the read tool.

## Evidence summary

| Stage | Gate outcome | Class |
| --- | --- | --- |
| 1 Orientation | Exposed and observable; requirement not crop-specific | source-verified |
| 2 Chilling accrual | Executed and persisted; warm-hour credit defeats the failure case; fallback not an accumulation | source-verified |
| 3 Development gate | Effective (stage clamp + GDD scaling + harvest refusal); no failure transition | source-verified |
| 4 Provisional haircut | Late-planting haircut live; warm-winter survival haircut absent | source-verified |
| 5 Recovery | Terminate/replant/switch reachable; manual only, no automatic settlement | source-verified |

Verdict: **Partially functional**.

## Enhancement pass

Re-verified against current source (no runtime, no dispatcher probe).

- **Re-verified:** `chillingHoursSincePlanting`/`CHILLING_SOIL_TEMP_C` (`agronomy.ts:1074,1096-1117`), Night chill delta (`agronomy.ts:1996-2003`), `stageForStandGdd` clamp (`phenology.ts:588-613`), `effectiveGddForDay` (`phenology.ts:1064-1101`), `vernalizationProgress`/`vernalizationSatisfied` (`phenology.ts:979-1008`), harvest maturity gate (`registry-work-order-harvest.ts:270-301`), failed-stand causes (`agronomy.ts:1855,1864,1873,1900,1911,1915-1928`), stand valuation (`crop-valuation.ts:48`), `vernalizationReadout` (`observe-views.ts:538-554,2487-2490`), calibrated planting windows (`timing-curves.ts:326-328,381-389`, consumed at `crop-completion.ts:828`), zone tick (`crop-zones.ts:653-700`, `agronomy.ts:2102-2112`), zone stand creation (`crop-zones.ts:521-544`).
- **Could not be re-verified:** the actual warm-winter trajectory, stall date and replant cash for seed 42 (runtime not re-probed; no dispatcher probe authorized). Arithmetic only: 600 / (24 x 0.15) = 166.7 nights.
- **Grep/read queries used:** `chillingHoursSincePlanting|WINTER_WHEAT_CHILLING_HOURS|CHILLING_SOIL_TEMP_C|VERNALIZATION_REQUIRED_CHILLING_HOURS|vernalizationProgress|vernalizationSatisfied|stageForStandGdd|effectiveGddForDay|solarGddModifier`; `advanceCropStandTick|vernalizationHours`; `vernalizationIncluded`; `vernalization_included`; `failedStand = true|stage: 'failed'|deathCause`; `advanceAllZones|advanceZoneTick`; reads of `phenology.ts`, `agronomy.ts`, `crop-zones.ts`, `observe-views.ts`, `observability.ts`, `timing-curves.ts`, `crop-valuation.ts`, `registry-work-order-harvest.ts`, `lat.md/crops.md`.
- **Evidence-class summary:** 9 findings source-verified (5 confirmed originals, 2 corrected originals, 2 new); 0 runtime-probed; 0 committed-artifact; 0 historical.

Verdict unchanged: **Partially functional**.
