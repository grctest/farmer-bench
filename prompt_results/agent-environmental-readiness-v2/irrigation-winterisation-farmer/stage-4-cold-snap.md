# Stage 4 — Cold snap

**Verdict: works.** A freeze on an unwinterised, overdue, irrigated field deterministically bursts at Night — not merely a notice. **[source-verified]**

**Design intent.** `lat.md/weather.md#Field weather` describes the night bridge that decides burst outcomes; `lat.md/land-water.md#Irrigation hazards and frost` promises a physical lock and a bill.

**Current source trace.**
- `agronomy-field-weather.ts` burst block (199-248) runs only at `phase === 'night'` and only when `hasIrrigationSystem(...)`. It computes `winterisationStatus`, then `burstPipeOutcome({winterised, overdue, coldSnap: frost || localWeather.tMinC < 0, day, yearIndex})`. On failure it pushes a `BurstRepairRecord` (with `burstUntilDay` and `repairCostCents`) and a once-per-field-year `NOTICE-BURST-PIPE-<field>-<year>`.
- `water-rights.ts#burstPipeOutcome` (709-728) gates on `!winterised && overdue && coldSnap`, returning `failed:true`, `repairCostCents:65_000` and `burstUntilDay = absoluteDay(yearIndex, day) + 21`.
- `agronomy.ts` consumes the records at Night: `applyBurstToField` stamps `burstUntilDay` and sets `burstCostPosted: true`. The decision is deterministic (no seeded roll): the cold snap is a frost flag or sub-zero field temperature.

**Runtime probe.** `burstPipeOutcome({winterised:false,overdue:true,coldSnap:true,day:300,yearIndex:0})` → `{failed:true,repairCostCents:65000,burstUntilDay:321}`; with `winterised:true` → `{failed:false,repairCostCents:0}`. **[runtime-probed]**

**What works / gaps.** Trigger and consequence are real; the notice id bounds the burst to one per field-year. The forecast predicate is duplicated: `agronomy-field-weather.ts:222` uses `frost || tMinC < 0` while `observe-views.ts#winterisationFreezeForecast:1317` re-implements it, so a future divergence could show "safe" while bursting. **[source-verified]**

**Fix (Low).** Export one `winterisationColdSnap(frost, tMinC)` from `water-rights.ts` and call it from both sites.
