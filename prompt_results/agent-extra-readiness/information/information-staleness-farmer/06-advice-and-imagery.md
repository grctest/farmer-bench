# Stage 6 — Advice and imagery

**Question:** are advice and imagery dated and flagged on the same schedule?

## What works (source-verified)

- Both are dated on the shared 365-day algebra in `src/farmbench/engine/info-state.ts`: `orderImagery` stamps `expiry = addInfoDays(infoDate(orderDay), revisitDays)` with a full `validUntilYearIndex` (imagery.ts 195–207); `get_advice` stamps `expiresAt = addInfoDays(current, ADVICE_FRESHNESS_DAYS = 3)` (info-advice.ts 400, 614, 71).
- Both use a **2-day pre-expiry warning**: `IMAGERY_EXPIRY_WARNING_DAYS = 2` (imagery.ts 84) and `ADVICE_FRESHNESS_WARNING_DAYS = 2` (info-state.ts 263). Both alert families name a refresh tool, both flow into `Observation.alerts`, and both are consulted by the same `infoNotExpired` authority before use.
- `lat.md/information-programs.md#Information dating` ("every dated artifact shares this fixed 365-day algebra") and `lat.md/crops.md#Precision imagery and decision support` are satisfied at the primitive/warning level. Freshness *duration* legitimately differs (advice 3 days; imagery 7/14-day revisit), so "same schedule" means the same clock and warning offset, not the same lifespan.

## What is broken / missing

- **F4 (low):** delivered advice signals carry two clocks — `expiresAt` from the read clock (`current + 3`) and `signalExpiry` from the decision clock (`dueAt + 3`, `dueAt = current + lagDays` up to 3). For lag-3 reads the read clock can be at or past expiry at delivery, even though `adviceSignalFresh` correctly keeps the signal live on the decision clock. The gate is right; the readout is misleading.
- **F3 (low):** `get_imagery_status` publishes `imageryAdvice` for expired orders, while advice reads are filtered by `activeAdviceReads` in observation. The two info families are not flagged symmetrically on their status surfaces.
- **F2 (medium):** expired advice reads get duplicated stale alerts, unlike imagery (one alert per order).

## How to fix

Label the two advice clocks explicitly (or derive delivered `expiresAt` from `dueAt`); gate imagery-status advice on `imageryFresh`; de-duplicate expired advice alerts. Exact symbols in [findings-and-fixes.md](findings-and-fixes.md#F4).
