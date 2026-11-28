# Stage 4 — Population assessment

Emerged plants vs. target population and the replant trigger. Evidence: **[SRC]**.

- `get_replant_advice` (`observability.ts:2451+`) returns emerged plants (`plants = stand?.emergedPlantsPerAcre`), a `trigger` from `replantTriggered(cropId, plants, janDayOfYearFromRunDay(plantingDay))` (`:2479-2483`), `crustLoss` from `crustingEmergenceLossFraction(...)` (`:2485-2490`), and `replantRecommended: stand?.replantRecommended ?? (trigger && feasible)` (`:2511-2512`). [SRC]
- The calendar-basis defect reported previously is **resolved**: the raw run-day value is no longer passed to the trigger. [SRC]
- The tool prefers the engine's persisted `stand.replantRecommended` when present, so the corrected trigger is what agents see in the early window. [SRC]

Residual: the `crustLoss` input still uses `field.rainMmLast48h ?? stand?.crustRain48hMm ?? 0`, so stale morning accumulators (finding 1) can understate loss until the night phase. [SRC]
