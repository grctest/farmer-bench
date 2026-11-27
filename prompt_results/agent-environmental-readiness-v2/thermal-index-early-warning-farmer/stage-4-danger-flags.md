# Stage 4 — Danger flags

**Question:** when do warnings fire, and do they agree with the loss bands?

**Source-verified thresholds:**
- `src/farmbench/engine/livestock-depth.ts:299-305` — `stressIsDangerous(index, 'heat')` uses fixed `HEAT_DANGER_THI = 80`; `stressIsDangerous(index, 'cold')` uses `COLD_DANGER_WINDCHILL_C = -12`.
- `:279-282` — `heatStressDanger(tMax, rh)` uses the humidity-aligned threshold `heatStressThresholdForHumidity(rh)` (32 °C equivalent), **not** the fixed 80.
- `observe-views.ts:2114-2123` publishes all three: `heatDanger` ( humidity-aligned), `coldDanger` (fixed −12), `thermalThreshold` (humidity-adjusted THI).
- Settlement bands: `livestock-tick.ts:230-249` applies heat mitigation when `tMaxC >= 32` and a thermal health penalty exists; `thermalBandsForDay` (`livestock-tick.ts:197-201`) supplies `thermalHealthPenalty`/`thermalMortality`.

**Assessment:** Both flags are live and sourced from the same weather truth as losses. There is a **presentation mismatch** (LOW): the observation carries a fixed `heatDanger` from `heatStressDanger` and a `thermalThreshold` from the humidity-aligned function, while `stressIsDangerous(..., 'heat')` (exported at `livestock.ts:725`) uses 80 — an agent may see `heatDanger: true` while a fixed-80 check says false in a humid 30 °C day.

**Fix:** in `observe-views.ts`, set `heatDanger = stressIsDangerous(thi, 'heat') || heatStressDanger(tMax, rh)` with an explicit `basis` string, or publish both flags with distinct names.
