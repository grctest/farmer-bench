# Stage 07 - Growth and monitoring

**Stage question.** Do soybeans advance planted -> emergence -> vegetative -> flowering -> grain fill (the "pod fill" stage) -> mature on the 1,200-GDD requirement through `createCropStand`, `gddForDay`, `stageForGdd`, `effectiveGddForDay` and the live tick advance, with vernalization irrelevant, `dailyQualityProduct` stage-gated, and `get_field_status` publishing population, stage, predicted flowering, water/N stress, pollination and the next enabling tool?

**Path reality.** Whole-field stands advance with the full quality integration. Zone stands advance GDD with quality fixed at 1.

**Verdict: Partially functional.**

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `createCropStand`, `gddForDay`, `stageForGdd`, `effectiveGddForDay`, `photoperiodFactor` exported; status tool registered. |
| Reachable | Pass | source-verified | Growth runs every agronomy tick on any stand. |
| Executed | Partial | source-verified | Whole-field: `advanceFieldCrop` -> `advanceCropStandTick`. Zoned: `advanceZoneTick` GDD only. |
| Effective | Partial | source-verified | Whole-field cumulative quality moves with stress; zone cumulative quality stays 1. |
| Observable & recoverable | Pass | source-verified | Stage, GDD, predicted flowering, Ky, ET deficit, pollination and replant advice are published. |
| Settled & durable | Pass | source-verified | GDD/quality history persists on the stand and is capped at maturity. |
| Repeatable & economical | Pass | source-verified | Deterministic seeded GDD. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Stand creation with GDD target and stage ladder | `src/farmbench/engine/phenology.ts:374-436` (`createCropStand`) | source-verified | Confirmed |
| Celsius GDD per day | `phenology.ts:439-462` (`gddForDay`) | source-verified | Confirmed |
| Stage from GDD fraction | `phenology.ts:465-479` (`stageForGdd`); fractions at `:113-128` (`STAGE_GDD_FRACTIONS`) | source-verified | Confirmed |
| Stand-aware stage (vernalization gate, flower cut hold) | `phenology.ts:588-613` (`stageForStandGdd`) | source-verified | Confirmed |
| Live tick advance closes the day at Night and updates yield | `phenology.ts:616-737` (`advanceCropStandTick`), biological yield cap at `:727-733` | source-verified | Confirmed |
| Whole-field advance is live | `src/farmbench/engine/crop-completion.ts:1773-1852` (`advanceFieldCrop`), called from `src/farmbench/engine/agronomy.ts:1989` | source-verified | Confirmed |
| `effectiveGddForDay` (vernalization x photoperiod x solar) | `phenology.ts:1064-1101`; called from `agronomy.ts:1157` (`quarterlyCropGdd`) | source-verified | Confirmed |
| `photoperiodFactor` | `phenology.ts:1011-1029`; day-neutral soybean passes no photoperiod input (`agronomy.ts:1143-1177` applies it only to the long-day class) | source-verified | Confirmed; irrelevant for soybean by design |
| Vernalization irrelevant for soybean | `soybean.json` `vernalization_included: false`; `agronomy.ts:270-276` classifies only winter wheat/long-day stands | source-verified | Confirmed |
| `advanceStandDayWithClimate` has no production caller | `phenology.ts:1129`; only `tests/unit/engine/phenology.test.ts` references it | source-verified | Prompt cites a test-only wrapper |
| Daily quality is a stage-weighted geometric product | `phenology.ts:740-...` (`dailyQualityProduct`), sensitivities set at planting (`crop-completion.ts:1057-1083`) | source-verified | Confirmed |
| Stage/quality/moisture observation | `src/farmbench/tools/registry/observability.ts:902-929` (water stress), `:675-680` (predicted flowering), `:1058-1072` (sprout risk) | source-verified | Confirmed |
| Pollination visible at flowering | `src/farmbench/engine/observe-alerts.ts:3051-3057`; contract at `src/farmbench/engine/observe.ts:929-933` | source-verified | Confirmed |
| Zone advance is GDD-only | `src/farmbench/engine/crop-zones.ts:653-693` (`advanceZoneTick` quality defaults 1); `agronomy.ts:2099-2113` | source-verified | Divergence |

## End-to-end trace

- **Public tools:** `plant_field`, `get_field_status`, `scout_field`, `get_replant_advice`.
- **Schema / registration / availability:** all registered; `get_field_status` phase `*`.
- **Handler:** planting builds the stand; the agronomy system advances it each phase.
- **Engine mutation:** `advanceFieldCrop` -> `advanceCropStandTick` (GDD, stage, quality accumulator, cumulative quality, biological yield); soil uptake is folded into the stand at `:1842-1850`.
- **Scheduler / Night:** the Night tick closes the day and the quality accumulator; the stand cannot advance another day until the prior day is closed (`phenology.ts:648-654` throws `crop quality day was not closed`).
- **Observation:** `get_field_status`, `get_observation`, spray-window alerts.
- **Ledger / NAV:** none directly; growing-crop NAV reads the stand (`crop-valuation.ts:47-...`).
- **Invariants:** quality accumulator and factors are validated (`state/invariants.ts:1095-1118`).

## Source-verified specifics

- Stage thresholds are fractions of the target: soybean's "pod fill" is the machine stage `grain_fill`; the guide publishes a pod-fill alias (SB-07 test).
- `biologicalYieldPerAcre` is capped at `yieldPotentialPerAcre` every Night, so growth cannot exceed the stand's potential - but the potential itself is not capped at the catalog ceiling (stage 9).
- Soybean is day-neutral in the engine (`photoperiodResponseClassForStand` returns `day_neutral` unless the stand is vernalization-included), so solar/photoperiod modifiers are skipped.

## Gaps

- **High (SBA-01):** zone stands receive no stress quality at all; the default opening is zoned.
- **Low:** `advanceStandDayWithClimate` is cited by the prompt as live but is a test-only wrapper; the live authority is `advanceCropStandTick`/`advanceFieldCrop`.
