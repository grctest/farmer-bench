# Verification - paid weather service

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`: `paid_weather_service` row (0.82 accuracy, 0.01 bias, 2,000c, 0-day lag, 0 owner-hours, sellsRecommendation false).
- The information network applies accuracy/bias to advice and exposes the source through the info tools (`lat.md/information-programs.md` design; `src/farmbench/tools/registry/info-advice.ts`).

## Not verified

- The exact multiplier chain constants (`sensorMultiplier x subscriptionMultiplier x ...`) were not re-read this session.
- Any economic outcome (no probe).
