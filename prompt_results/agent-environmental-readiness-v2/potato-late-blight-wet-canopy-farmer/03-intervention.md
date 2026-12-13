# Stage 3 - Intervention

Stage question: does a timely spray or resistant variety change the persisted pressure rather than only a notice?

## What works

- A fungicide completed inside the recorded blight window does change settlement, not just a notice: `potatoBlightProtectantWindow` resolves the window (flowering -10..+14 days) and `potatoBlightTimingAdjustment` returns a mild value factor and a grade floor when the spray lands in it (`src/farmbench/engine/crop-completion.ts:1313-1355`; `src/farmbench/engine/crop-quality.ts:2000-2030`; harvest caller `src/farmbench/engine/crop-completion-harvest.ts:981-1005`).
- The pressure window is only recorded when the persisted blight pressure is at least 0.3, so the timing gate is pressure-aware (`src/farmbench/engine/crop-completion.ts:1332-1344`).
- The result reaches the lot: `diseaseFactor` multiplies `settledValueFactor` and `diseaseGrade` enters `combinedGrade` -> `worstGrade` (`src/farmbench/engine/crop-completion-harvest.ts:1169-1178`, `1245-1258`, `1334-1360`).
- The spray-window alert names `spray_field` while the window is open (`src/farmbench/engine/observe-alerts.ts:1321-1328`).

## What is broken or missing for an AI agent

- **Spray never changes the persisted pressure** (PB-1). `potatoBlightPressure` reads only weather, stage and rotation (`src/farmbench/engine/crop-quality.ts:63-102`), and `potatoBlightQuality` applies its multiplier unconditionally (`106-109`; `src/farmbench/engine/agronomy.ts:1709`). A fungicide affects the harvest timing adjustment and the separate pest-profile channel, but the state that drives in-season quality, the cure grade and storability is untouched. An agent cannot lower the blight state it is being charged for.
- **Variety resistance never changes blight** either (PB-1). `diseaseResistance` scales a generic pest-sensitivity weight at planting (`src/farmbench/engine/crop-completion.ts:1057-1063`) but is not an input to the blight helper, and no potato catalog field carries a blight-specific resistance trait (grep finds no `blight_resistance` anywhere in `src`).
- **The only priced spray value helper is dead** (PB-4). `diseaseWindowSprayValue` - which halves pressure for a resistant variety and stacks the window - has no caller (`src/farmbench/engine/crop-interventions.ts:500-534`).
- **The agent cannot tell whether a spray helped.** The harvest report carries no sprayed-protectant flag or window membership, so the only observable difference is a lower value/grade after the fact.

## Verdict

A timely spray has a real settlement effect through the timing adjustment, but it is a separate gate, not a change to the persisted pressure; variety resistance has no blight effect at all.
