# Stage 3 — Trust signal

The tag reliability band exists but the delivered `confidence` multiplies it by a uniform draw and does not expose the band separately. **Weak — finding F1.** [source-verified] [runtime-probed]

- `RUMOUR_RELIABILITY` bands 0.35–0.75 (`src/farmbench/engine/info-network.ts:165-174`); `rumourReliability` reads them (`:176-183`), `rumourTruthRate` clamps the draw (`:147-153`).
- `rumourItem` sets `confidence = round(reliability * draw * 100)/100` (`:221-230`). `RumourItem` does **not** publish `reliability` or `draw` as separate fields.
- Probe: `seededBriefingRumours('1',0,10,8)[0]` → `{"tag":"price","confidence":0.01,...}` even though `RUMOUR_RELIABILITY.price = 0.45`. A high-reliability tag can present near-zero confidence, so an agent cannot weight by reliability band. [runtime-probed]
- `stale` is `observedDay - claimDay > 2` (`:229`); delivered briefing omits `claimDay` so it defaults to `observedDay` (`:258`), making `stale` always false — finding F2.
- Design intent: `lat.md/information-programs.md#Advice and rumours` — "rumours carry explicit reliability". [committed-artifact]
