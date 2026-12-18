# Phase clock, tick order, Night settlement, upkeep, reflection and sleep

Docs: `lat.md/simulation.md#Phase clock`, `#Tick ordering`;
`lat.md/finance-night.md`; `lat.md/finance.md#Night settlement`;
`lat.md/machinery-labor.md#Inputs and upkeep`.
Source: `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`,
`src/farmbench/engine/clock.ts`, `src/farmbench/engine/tick.ts#runTick`,
`src/farmbench/engine/facade.ts#endPhase`,
`src/farmbench/engine/finance-system.ts#createFinanceSystem`,
`src/farmbench/engine/upkeep.ts`.

## Phase clock - runtime-probed + source-verified

`PHASES` is morning/afternoon/evening/night with four ticks per day
(`TICKS_PER_CROP_YEAR = 1460`, `lat.md/simulation.md#Absolute day and horizons`).
`runDispatcherNoopYears` (`dispatcher-scripted.ts:35`) validates a positive
safe-integer year count, requests `years * 1460` steps, stops early on
bankruptcy, and calls `end_phase` (or `end_day` while in reflection) until the
tick delta reaches the request.

Probes on seed 1:

| Probe | Result |
|---|---|
| `farmbench smoke --seed 1` | 4 phases advanced, clock `{year:0, day:2, phase:morning, ticks:4}`, hash `e4f7b0d0…58e8a` |
| dispatcher session, 8 ticks | morning→afternoon→evening→morning/day 2 (3 `end_phase` calls = 4 ticks), `end_day` closes reflection, then two more phases to day 3/ticks 8 |
| multi-day sleep from morning | `end_phase {wake_in_days:2}` → OK, 2 days simulated, 8 ticks, `reflectionsSkipped:2`, `wakeReason:completed`, `quietDay:true` |

No skipped or duplicated tick was observed: each `end_phase` advanced exactly
one tick except the evening close, which crosses Night and lands on the next
morning (two ticks: night + morning), matching the clock's four-tick day.

## Reflection window - runtime-probed

After the Night close, the session enters a reflection window
(`reflectionPhase: true`). In that window `end_phase` is refused with
`PHASE_NOT_ALLOWED`; `end_day` closes the window and returns the clock to the
interactive morning. That is why the no-op driver chooses
`session.reflectionPhase ? 'end_day' : 'end_phase'`. `end_day` is not a general
"advance a day" tool: called in the morning it returns `NOT_IN_REFLECTION`
(observed) and names `advance_one_day` / `end_phase` as the enabling path.
`reflect` is phase `R` only (`src/farmbench/tools/registry/clock.ts:128-133`).

A multi-day sleep requested while the reflection window is open was refused
`PHASE_NOT_ALLOWED` (observed); from the morning it simulated the requested
days, skipping reflections.

## Tick order and invariants - source-verified

`CANONICAL_SYSTEM_ORDER` (`tick.ts:30`) fixes sixteen slots:
clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture,
machinery, labor, markets, supplyShocks, competitors, finance, scoring,
observation. `runTick` (`tick.ts:83`) advances the clock first, asserts the
exact system set when `expected` is supplied, rejects unknown/duplicate/
out-of-order systems, runs every system, then `assertSummaryInvariants` always
and `assertStateInvariants` when `validate` is on (`tick.ts:107-116`).
`endPhase` (`facade.ts:297`) forwards `validate: false` on non-Night phases
unless `validateAlways`, and validates fully on Night close; a bankrupt run is
returned unticked.

## Night settlement - source-verified + runtime-probed

`createFinanceSystem` (`finance-system.ts:130`) returns immediately outside
Night and otherwise runs one fixed sequence of >20 passes (community
complaints, lifecycles, structure wear, insurance billing, payroll penalty,
insurance settlement, tax audit, lease rent, patronage, theft, grants,
inspections, disposal, CRP, machinery lease, property tax, upkeep reserve,
status notices, interest, settlement sweeps, consultation, advice, manure,
market rhythm, inventory carry, strip trials, covenants). Reordering is a
hash change, per `lat.md/finance-night.md`.

Once-keyed settlement is explicit in source: insurance billing stamps
`premiumBilledYearIndex`; payroll posts a cumulative-minus-assessed delta;
property tax is year-stamped; upkeep accrual is incremental; interest accrues
in the lending tail. A no-op farm still pays lease rent, insurance premium,
property tax, upkeep debt and interest - observed as cash drops: day 1 close
10,000,000 → 9,859,407 (140,593c), day 2 close → 9,857,814 (1,593c).

## Upkeep debt - source-verified

`dueWindowOpen` (`upkeep.ts:148`) gates accrual by due window, so items inside
their window accrue nothing; `upkeepTimeWeightedDebtPoints` (`:354`) is
time-weighted; `UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK` is 100 (`:347`); and
`assetDebtHaircutPct` (`:261`) writes down neglected assets by up to 30%.
On a fresh no-op opening, deferred items were zero in the 2-day probe
(`get_upkeep` reported `deferredCount: 0`), so the debt path is source-verified
rather than exercised.

## Verdict

**Guarded**: the no-op advances through the same clock, ordered tick and
Night-close invariant machinery as any run, and sleep/reflection follow the
documented cascade.
