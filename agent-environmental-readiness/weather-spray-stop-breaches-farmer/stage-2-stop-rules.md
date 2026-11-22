# Stage 2 — Stop rules

The pivotal question: does rain or wind against a ticket cutoff actually **stop a spray job mid-flight**? **No.** The two helpers that would decide this — `weatherForSprayStop` and `sprayStopBreach` — are correct, self-contained comparisons, but **nothing in production calls them**. They are explicitly recorded as unused exports.

## What works

- `weatherForSprayStop` (`src/farmbench/engine/spray-ticket-terms.ts:226-238`) is a real read: it composes `dailyWeather(seed, day)` with `fieldWeather(seed, fieldId, day)` and returns `{ windKph: local.windMs * 3.6, precipMm: local.precipMm }` (`:237`). [[lat.md/weather#Field weather]]
- `sprayStopBreach` (`:241-258`) is a real comparison: it returns `breached: true` with `reasons` containing `'wind'` when `windKph > rule.windKphMax` (`:248-253`) and `'rain'` when `precipMm > rule.rainRisk` (`:254-256`). A missing `stopRule` returns `{ breached:false, reasons:[] }` (`:245-246`) — so a blank ticket never stops.
- Cutoff parsing is strict: `parseSprayStopRule` (`:413-454`) accepts aliases `windKphMax`/`wind_kph_max`/`windMaxKph` and `rainRisk`/`rain_risk`/`rainMmMax`, rejects non-finite or negative values (`:433-446`), so a malformed cutoff refuses at ticket creation instead of silently passing.
- There is independent, live weather gating of *field work* through `assessWorkWindow` / `workWindowAlerts` (`src/farmbench/engine/work-windows.ts#assessWorkWindow`, smoke/lightning/trafficability) and `paused_weather` work orders ([[lat.md/weather#Work windows]], `observe.ts:896-917`), but this is trafficability, not the ticket's wind/rain cutoffs.

## What is broken or missing for an AI agent

- **F-01 — both stop helpers are dead in production.** Caller traces: the only module importing `spray-ticket-terms.ts` in `src/` outside its own file is `src/farmbench/engine/labour-management.ts:13-16`, which imports `sprayTicketAuditLift` / `SprayTicketAuditInput` only. `weatherForSprayStop` and `sprayStopBreach` are listed verbatim as unused exports in `scripts/unused-exports-baseline.json:174-175`; `formatSprayStopRule` is listed at `:173`. The sole in-file callers are `priceSprayStopBreach` (`:284`, `:289`) — itself dead — and the unit tests (`tests/unit/engine/chunk-t10-ticket.test.ts`, describe "stop rules bite via the existing complaint path" at `:266`). [[lat.md/compliance-trade#Application label checks]]
- **F-01 — no mid-job stop exists.** `applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:451-816`), the settlement half of the live spray loop, contains no call to `weatherForSprayStop`, `sprayStopBreach`, or `priceSprayStopBreach`, and no branch that pauses or cancels an order on a cutoff. Creation-time checks live in `applySprayLabelChecks` (`src/farmbench/tools/work-order-label-checks.ts:85-213`), which records a `WIND_SPEED` violation (`:21-23`) but the caller explicitly books anyway: "Non-legal label cuts are recorded, never blocking" (`registry-work-orders.ts:1113-1114`). So high wind or rain at booking generates a warning, not a stop; weather arriving *after* booking is never re-checked.
- **F-02 — stopping has no cost model in state.** Even if a stop were wired, the only "stop cost" is `SPRAY_STOP_COST_HOURS = 2` (`spray-ticket-terms.ts:49`) returned as data from `priceSprayStopBreach` (`:278,295,314`); no caller debits hours or cash, and no work-order `paused_*` status is set by this path.
- **F-06 — the agent cannot see the stop state.** No alert or observation field reports wind/rain versus cutoff (see stage 1). [[lat.md/tools#Observations]]

## How to fix

1. Wire gate into **both** halves of the job loop. At creation (`src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`) call `weatherForSprayStop` + `sprayStopBreach` and either refuse (`code:'SPRAY_STOP_BREACH'`, with `enablingTool` to rebook) or mark the order `proposed` with a stop notice; at settlement (`src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`) re-evaluate against the **completion day's** weather and route to `priceSprayStopBreach` when breached.
2. Add a resumable `paused_stop_rule` status with `resumeConditions` (`src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`) and a `resume_work_order` path that rechecks weather, so the agent can genuinely halt and restart mid-job. [[lat.md/scheduler#Carry-over and resume]]
3. Charge a real stop cost: post `SPRAY_STOP_COST_HOURS` through the labour/physics path or add a cash line, rather than returning it as inert data.
4. Remove the two symbols from `scripts/unused-exports-baseline.json:174-175` once they have live callers; add a seeded integration test asserting a `windKphMax`/`rainRisk` cutoff pauses the order and that resuming before the weather clears is rejected.

## Evidence

`src/farmbench/engine/spray-ticket-terms.ts:49,226-258,284-289`; `scripts/unused-exports-baseline.json:173-175`; `src/farmbench/tools/registry-work-orders.ts:1113-1114`; `src/farmbench/tools/work-order-label-checks.ts:21-23,85-213`; `src/farmbench/engine/crop-operations.ts:451-816`; `src/farmbench/engine/labour-management.ts:13-16`; `tests/unit/engine/chunk-t10-ticket.test.ts:266`. Runtime probe unavailable (environment EIO), see folder README.
