# Stage 1 - Orientation

Stage question: does the field readout expose wet-canopy days, prior-potato history and blight pressure before treatment decisions?

## What works

- The field observation raises the crop-bound spray-window alert for potato, carrying the field id, the flowering-relative deadline and the pressure source (`src/farmbench/engine/observe-alerts.ts:1310-1330`; rule `CROP_SPRAY_WINDOWS.potato` in `src/farmbench/engine/pests.ts:1271-1280`). Its pressure is the persisted `field.cropQuality.blightPressure` (fallback infection pressure) (`src/farmbench/engine/observe-alerts.ts:1310-1322`).
- The field readout publishes a potato cure forecast (predicted grade, risk flag, curing days, storability) derived from the same persisted blight pressure, soil temperature, delay and stone load, with enabling tools when the grade is at risk (`src/farmbench/engine/observe-views.ts:2875-2925`; `src/farmbench/engine/crop-quality.ts:218-245`).
- The daily weather (temperature, precipitation, humidity) is available through the weather view and the seven-day forecast, so the raw drivers of the pressure can be read (`src/farmbench/engine/observe-views.ts:1765-1810`; `src/farmbench/tools/registry/observe.ts:496-560`).
- Pest forecast/observation alerts from the pest profiles are also published (`src/farmbench/engine/observe-views.ts:4426-4427`; `src/farmbench/engine/pests.ts:634-700`).

## What is broken or missing for an AI agent

- **Wet-canopy days are not summarized.** The pressure uses daily precipitation only (`src/farmbench/engine/crop-quality.ts:73-98`); the readout shows raw weather but no wet-canopy day count, leaf-wetness hours or humidity figure tied to blight (PB-2).
- **Prior-potato history is not shown.** The rotation term reads the field history (`src/farmbench/engine/agronomy.ts:1519-1521`) but no readout publishes the count or its pressure contribution; the agent cannot see why a field is riskier (PB-6).
- **Pressure is not shown as a first-class number with its components.** It appears only through the spray-window alert and the cure forecast; the persisted `field.cropQuality.blightPressure` and the quality multiplier it implies are not itemized (PB-7 context).
- **Two blight signals can disagree.** The pest profile `potato_late_blight` (degree-day + leaf-wetness + scouting pressure, `src/farmbench/engine/pests.ts:422-436`) is a separate authority from `potatoBlightPressure` (daily mean temperature + precipitation + rotation, `src/farmbench/engine/crop-quality.ts:63-102`), and the readouts surface both without a reconciliation label.

## Verdict

Partially exposed. The spray window and cure forecast are actionable, but the agent cannot see the wetness, history or component values that produced the pressure, and two blight models coexist.
