# Stage 4 — Timeliness

`advisedLagDays` reduces lag and advances signal delivery for grounded topics; for weather/equipment reads the change is label-only. **Partial — findings F1, F3.** [source-verified] [runtime-probed]

- Probe: `advisedLagDays(1, undefined, day10, 'market_analyst') = 1`; with `market_news` active `= 0`. [runtime-probed]
- `get_advice` computes `lagDays = advisedLagDays(...)` (`info-advice.ts:424-429`), uses it in `stalenessMultiplier = 1 + lagDays*0.15` (`:464`) and `provisionalLabelDay = offsetInfoDays(current, -lagDays)` (`:497`), and sets the pending signal's `dueAt` via `makePendingAdviceRequest` (`:532-543`, `market-advice.ts:287-315`).
- Limitation: pending signals exist only when `marketTopic = isAdviceTopic(topic)` (`info-advice.ts:296,532`), i.e. the 7 market topics in `market-advice.ts:37-45`. Weather (`weather/heat/cold/storm/frost`) and equipment topics get no delayed signal, so reduced lag affects only published metadata there. [source-verified]
- `weather_premium` has `lagReductionDays = 0` and `paid_weather_service` has `lagDays = 0` (`info-subscriptions.ts:47-58`, `info-network.ts:125-133`), so there is no timeliness to buy on the weather source (F3).
