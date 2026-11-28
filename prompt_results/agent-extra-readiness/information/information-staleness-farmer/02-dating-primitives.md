# Stage 2 — Dating primitives

`addInfoDays` and `offsetInfoDays` advance dates correctly on the 365-day clock. **Works.** [runtime-probed] [source-verified]

- `infoDate` validates year ≥ 0 and day 1..365; `addInfoDays` maps `yearIndex*365 + day - 1 + days`, wraps to next year, rejects negative offsets; `compareInfoDates` orders on the absolute day — `src/farmbench/engine/info-state.ts:257-282`.
- `infoNotExpired` is inclusive (`current <= expiry`) and `offsetInfoDays` accepts signed offsets but clamps at absolute day zero — `info-state.ts:284-305`.
- Probes: `addInfoDays({0,365},1) = {yearIndex:1,day:1}`; `offsetInfoDays({0,1},-3) = {yearIndex:0,day:1}`; `infoNotExpired({0,5},{0,5}) = true`. [runtime-probed]
- Live uses: `addInfoDays` for advice expiry (`info-advice.ts:343,498`), subscriptions/sensors (`info-economy.ts:496`), consultations (`consultation.ts:404,424`); `offsetInfoDays` for `provisionalLabelDay` (`info-advice.ts:497`). [source-verified]
- Design intent: `lat.md/information-programs.md#Information dating`. [committed-artifact]
