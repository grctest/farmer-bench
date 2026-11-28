# Stage 6 — Heat at flowering (planting-window farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Predicted and actual flowering flow through GDD, vernalization and photoperiod into stage-specific heat loss and final grade/yield; the effect is persisted and consumed by settlement rather than being cosmetic.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| GDD / stage / flowering | `phenology.ts#gddForDay/#stageForGdd/#vernalizationProgress/#photoperiodFactor` | source-verified |
| Daily quality product | `phenology.ts#dailyQualityProduct` | source-verified |
| Heat-at-flowering factor | `timing-curves.ts#floweringHeatYieldFactor` | source-verified |
| Stand creation | `phenology.ts#createCropStand` | source-verified |
| Agronomy quarterly GDD | `agronomy.ts#quarterlyCropGdd/#createAgronomySystem` | source-verified |
| Settlement consumption | `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |

## Complete trace

- **Public tool/action & schema:** observed through `get_field_status`/`get_weather_forecast` (stage 1); no dedicated heat tool is required.
- **Registration & availability:** observation reads are `phase:'*'`.
- **Handler:** n/a (engine-internal phenology).
- **Engine mutation:** `createCropStand` initializes stand GDD/quality; Night advances `dailyQualityProduct` and heat exposure at flowering stage.
- **Scheduler/Night caller:** `agronomy.ts#createAgronomySystem` and `quarterlyCropGdd` drive stage advancement.
- **Persisted state/invariants:** stand quality/GDD persist on `field.cropStand`.
- **Observation/alert:** flowering stage exposed through field status observations (`buildObservation`).
- **Ledger/NAV settlement:** `floweringHeatYieldFactor` reaches yield/grade in `applyCropWorkOrderCompletion`, so the same persisted quality reaches sale valuation.
- **Exact source symbols:** `phenology.ts#createCropStand/#gddForDay/#stageForGdd/#vernalizationProgress/#photoperiodFactor/#dailyQualityProduct`, `timing-curves.ts#floweringHeatYieldFactor`, `agronomy.ts#createAgronomySystem`.

**No finding.** Source-only: runtime success and persona effect magnitude are not claimed.
