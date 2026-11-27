# Stage 4 — Cold snap

**Verdict: Works.** A freeze on an unwinterised, overdue, irrigated field deterministically bursts at Night — not merely a notice.

**Design intent.** `lat.md/weather.md#Field weather` states the night bridge "decides" burst; `lat.md/land-water.md#Irrigation hazards and frost` promises a physical lock and a bill.

**Source-verified trace (S).**
- `agronomy-field-weather.ts#settleFieldWeatherAndSoil` burst block (`:199-248`) runs only at `phase === 'night'` and only when `hasIrrigationSystem(...)`. It computes `winterisationStatus`, then `burstPipeOutcome({winterised, overdue, coldSnap: frost || localWeather.tMinC < 0, day, yearIndex})`. On `burst.failed`, it pushes a `BurstRepairRecord` (with `burstUntilDay` and `repairCostCents`) and a once-per-field-year `NOTICE-BURST-PIPE-<field>-<year>` notice.
- `water-rights.ts#burstPipeOutcome` (`:709-728`) gates on `!winterised && overdue && coldSnap`, returning `failed:true`, `repairCostCents:65_000` and `burstUntilDay = absoluteDay(yearIndex, day) + BURST_REPAIR_WINDOW_DAYS` (21).
- `agronomy.ts:1583-1596` consumes the records at Night: `applyBurstToField` stamps `burstUntilDay` and sets `burstCostPosted: true`. The burst check is deterministic, not a seeded roll (the "cold snap" is `frost` or sub-zero field temperature).

**Runtime probe (R).** `burstPipeOutcome({winterised:false,overdue:true,coldSnap:true,day:300,yearIndex:0})` → `{failed:true, repairCostCents:65000, burstUntilDay:321}`; with `winterised:true` → `{failed:false, repairCostCents:0}`.

**What works / gaps.** Trigger and consequence are real and deterministic; burst is bounded to one per field-year by the notice id. Nuance: the `coldSnap` predicate is broad (`frost` flag OR `tMinC<0`), so any freezing night past day 280 triggers it — intended, but the agent cannot see a "tonight will burst" forecast until `freezeRiskTonight` in observation (`observe-views.ts#winterisationFreezeForecast`, which mirrors the same predicate).

**Fix.** Share one predicate function between `agronomy-field-weather.ts` and `observe-views.ts#winterisationFreezeForecast` so forecast and settlement can never diverge (Low: extract `winterisationColdSnap(...)` in `water-rights.ts`).
