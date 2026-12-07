# Stage 7 - Growth and monitoring

## Stage question

Does a planted corn stand actually advance through planted -> emergence -> vegetative -> flowering -> grain fill -> mature with the VE/V6/VT/R1/R6 markers, and does the agent get enough observation to see a lagging stand or an approaching heat window before it is too late?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_field_status`, `get_crop_guide`, `get_replant_advice`, `scout_field` are registered; no monitoring action is hidden behind an unavailable domain. |
| Reachable | Pass | source-verified | The opening field starts empty; after planting, the stand is persisted on `field.cropStand` and the agronomy tick advances it daily. |
| Executed | Pass | source-verified | `advanceStandDayWithClimate` is called from the agronomy field pass (`agronomy.ts:1989-2003`). |
| Effective | Pass | source-verified | GDD accrual changes `stage`, `gddAccrued`, `dailyQuality`/`cumulativeQuality` and the yield potential read. |
| Observable & recoverable | Pass | source-verified | Field status publishes stage, population, emerged plants, predicted flowering (advisory), water/N stress, crusting and next-tool hints; `get_replant_advice` gives a recovery path. |
| Settled & durable | Pass | source-verified | Stand state persists across ticks and the year boundary; quality history is bounded. |
| Repeatable & economical | Pass (technical) | source-verified | Stage thresholds are deterministic; no runtime probe was run. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Six-stage ladder and GDD fractions (vegetative 0.15, flowering 0.5, grain fill 0.7, mature 0.95) | `src/farmbench/engine/phenology.ts:113-122` (`STAGE_GDD_FRACTIONS`), `:465-479` (`stageForGdd`) | source-verified | Wired |
| Stand creation with predicted flowering and target population | `phenology.ts:374-440` (`createCropStand`) | source-verified | Wired |
| Daily GDD and stage advancement | `phenology.ts:439` (`gddForDay`), `:1129` (`advanceStandDayWithClimate`), `:1064` (`effectiveGddForDay`) | source-verified | Wired |
| Stand-stage authority | `phenology.ts:588` (`stageForStandGdd`) | source-verified | Wired |
| Vernalization gated (irrelevant for corn: no vernalization flag) | `phenology.ts:979` (`vernalizationProgress`); corn catalog `vernalization_included: false` (`corn.json:8`) | source-verified | Returns neutral for corn |
| Photoperiod and solar response | `phenology.ts:1011` (`photoperiodFactor`), `:1103` (`solarGddModifier`) | source-verified | Wired; corn is day-neutral |
| Daily quality product is stage-gated | `phenology.ts:740` (`dailyQualityProduct`); applied in `agronomy.ts` quality block | source-verified | Wired |
| Field status publishes stage, population, predicted flowering, stress and enabling hints | `observability.ts:640-720` | source-verified | Wired |
| Growing crop value reads the stand | `crop-valuation.ts:47` (`growingCropValueCents`) | source-verified | Wired into NAV |

## Full trace

- Public tool: `get_field_status` (`observability.ts:460`), `get_crop_guide` (`:1633`), `get_replant_advice` (`:2682`), `scout_field` (`field-work.ts:681`).
- Schema/registration/availability: read tools phase `*`, one registration, closed schemas exported by `exportToolSchemas` (`registry.ts:844`), filtered by `availableToolsForState` (`registry.ts:747`).
- Handler: plant completion `createCropStand` (`crop-completion.ts:1103-1145`) -> agronomy `advanceFieldCrop`/`advanceStandDayWithClimate` (`agronomy.ts:1989-2003`).
- Engine mutation: `gddAccrued`, `stage`, `dailyQuality`, `cumulativeQuality`, `qualityHistory`, `emergedPlantsPerAcre`, `floweringHotDays`, `predictedFloweringDay`.
- Scheduler/Night: GDD accrues only while trafficable and thermally open; hot-day counters increment at Night.
- Observation: field status stand block; flowering projection is explicitly advisory at a fixed 12 GDD/day (`observability.ts:707-715`).
- Ledger/NAV: no direct posting; growing crop value feeds NAV (`crop-valuation.ts:47`).
- Invariants: quality channels are clamped 0..1 (`agronomy.ts`/`phenology.ts`), and stand bounds are checked in state invariants.

## Source-verified specifics

- Corn is day-neutral in this model (`photoperiodResponseClassForStand` returns `day_neutral` unless `vernalizationIncluded`), so photoperiod never gates corn; solar modulation still scales GDD.
- The flowering date is a planting-day projection at a fixed daily rate, not a weather-updated forecast. The status payload says so (`basis: 'fixed mean GDD/day from planting'`, `advisory: true`), and the agent can compare it with actual stage/GDD progress.
- Quality is a geometric product across channels (`dailyQualityProduct`), so one failed channel drags the stand down instead of being averaged away.

## Gaps

- No runtime probe: the stand-advance loop was verified in source, not executed.
- The flowering projection can drift from reality under abnormal weather by design (fixed rate); it is an observation, not an authoritative forecast.
