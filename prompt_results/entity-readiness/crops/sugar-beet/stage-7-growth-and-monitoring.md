# Stage 7 — Growth and monitoring

**Stage verdict: Fully functional for stand mechanics; partially functional for
sugar-beet-specific observability.** GDD/stage advance, quality product, flowering
prediction and water/N stress are all live and published. The published stage ladder
is generic grain stages, and there is no sucrose trajectory or root-bulking marker.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| `createCropStand` uses 1,550 GDD / 4.4 °C base | `src/farmbench/engine/phenology.ts#createCropStand:202-251`; GDD from catalog loaded via `crop-completion.ts` | source-verified | Executed |
| `gddForDay` Celsius | `phenology.ts#gddForDay:254-277` | source-verified | Effective |
| `stageForGdd` | `phenology.ts#stageForGdd:280` | source-verified | Effective |
| `advanceStandDayWithClimate` / `effectiveGddForDay` / `photoperiodFactor` | `phenology.ts#advanceStandDayWithClimate:759`, `#effectiveGddForDay:709`, `#photoperiodFactor:665` | source-verified | Executed |
| `dailyQualityProduct` stage-gated | `phenology.ts#dailyQualityProduct:414`, called `:375,637` | source-verified | Effective |
| `predictedFloweringDayFor` published | `phenology.ts#predictedFloweringDayFor:13`; `observability.ts:303` | source-verified | Observable |
| `get_field_status` publishes stand | `observability.ts:311-317` (`crop.stage`, `gddAccrued`, stress fields) | source-verified | Observable |
| Root-bulking stage | **absent** — `get_crop_guide` hard-codes grain ladder `observability.ts:825-832`; `CropStage` union has no root bulking | source-verified | Observable (fails) |

## Full trace

- **Public tool / action + schema**: `get_field_status` (`observe`, `*`, `field_ids[]`, `include_zones`) `observability.ts:182`; `get_crop_guide` (`observe`, `*`, `crop`) `observability.ts:774`; `advance_one_day` (clock tool) for multi-day advance.
- **Registration / availability predicate**: single entries; phase `*` read tools.
- **Handler**: `getFieldStatus.invoke` reads `field.cropStand` fields; `getCropGuide.invoke` reads `ZONE_GDD_TARGETS` and returns generic bulletin.
- **Engine mutation**: none (read tools); stand advanced by `createAgronomySystem` per tick via `advanceStandDayWithClimate`, folding `dailyQualityProduct` into `cumulativeQuality`.
- **Scheduler / Night caller**: `runTick` (`src/farmbench/engine/tick.ts#runTick`) runs agronomy system in canonical order; GDD uses local weather and climate regime.
- **Persisted state + invariants**: `CropStand` fields listed above; quality-ledger and sensitivities-sum-to-one checked in `assertStateInvariants`.
- **Observation / alert**: `observe.ts#buildObservation` carries stand/deadline/alerts into prompts; no sucrose series.
- **Ledger / NAV settlement**: growing-crop value `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` feeds NAV; FORCED_LIQUIDATION_HAIRCUITS sole growing-crop haircut authority (per `lat.md/scoring.md`).
- **Evidence class**: source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass |  |
| Executed | Pass | Stand advances across 1,550 GDD (SV). |
| Effective | Pass | Stress folded into cumulative quality. |
| Observable/recoverable | **Fail for crop-specific signals** | No sucrose/tare or root bulking (SB-01). |
| Settled/durable | Pass | Stand state persists across ticks/year. |
| Repeatable/economical | Pass (tech) |  |

Findings: **SB-01**.
