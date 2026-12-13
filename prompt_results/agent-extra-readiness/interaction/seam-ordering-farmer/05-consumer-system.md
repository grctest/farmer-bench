# Stage 5 - Consumer system

Prompt stage 5: trace `runScheduler`; does the consumer read the freshly
produced state rather than the previous tick's value?

## What works

`runScheduler` (`src/farmbench/engine/scheduler/index.ts:679-1560`) is the real
dispatch authority, entered from `createSchedulerSystem`
(`scheduler/index.ts:2207-2635`, call at `2452`) after Night automations and
pause carry-over. It reads `field.trafficable` from state at every gate that can
let work run on a field:

| Gate | Location |
|---|---|
| Active order pause ("field not trafficable" notice) | `965-968` |
| Queued order dispatch skip | `1235-1238` |
| Paused-order auto-resume | `1724-1727` (field resolved at `1710`) |
| Breakdown-recovery resume | `1803-1806` (field resolved at `1796`) |
| Work-window gate | `623-635`, called at `1735` and `1838` |

Each gate honours the order-level `trafficOverride`
(`trafficOverrideFor`, `613-617`), and the active-order path pauses with an
agent-visible notice naming the enabling tool (`975-995`). The scheduler is
otherwise deterministic: orders are sorted by `sortWorkOrders`, resources are
derived once (`700-704`), and the final state is invariant-checked
(`1549`).

## What is broken or missing

1. **The consumer reads the previous tick's value (SO-01).** The field map is
   built once from the incoming state (`710-712`), which the scheduler receives
   after `climate` and `events` but **before** `agronomy` has run this tick
   (`tick.ts:33-50`, `106-108`). At phase P the scheduler therefore uses the
   flag agronomy wrote while processing phase P-1. A flood event that starts
   in this very tick is already in `state.events` (events runs at index 2) but
   is invisible to the scheduler, because the flag it reads predates it.
   Agronomy then marks the field untrafficable in the same tick
   (`agronomy.ts:1419-1444`), so the field is worked one phase under flood. The
   machinery system, running after agronomy, sees the fresh value - two
   consumers, two vintages in one tick.

2. **The field view is frozen for the whole pass.** `fieldById` is never
   refreshed after zone commits update field state during dispatch
   (`1157`, `1488-1514`). Later orders in the same pass still decide on the
   pre-commit field view. (The commit path does not recompute `trafficable`
   either, so this compounds the staleness rather than fixing it.)

3. **The queued path is silent (SO-04).** At `1235-1238` an untrafficable field
   simply `continue`s: the order stays `queued`, no notice is emitted, no
   enabling tool is named. The active path pauses with an explanation, but a
   never-dispatched queued order gives the agent nothing to act on.

4. **The consumer mixes trafficability sources.** Dispatch reads the cached
   flag, while `observedConditionsForOrder` (`568-610`) reads live
   `field.soil` for resume conditions. One pass can therefore believe the field
   is trafficable (flag) while the resume gate sees saturated soil, or the
   reverse.

5. **Resume conditions use an un-regimed weather draw (SO-07).**
   `observedConditionsForOrder` calls `dailyWeather(seed, day)` (`575-580`,
   `588`) with the default `normal` regime, while agronomy resolves weather
   through `weatherForRunDay` with the persisted climate regime
   (`agronomy.ts:1238-1243`, `weather.ts:1974-1986`). Under a drought or wet
   regime, `rainNextTicks` and the soil gates the resume decision sees do not
   match the weather the simulation will actually apply.

## Fix

- Give the scheduler a trafficability read that is derived from the same live inputs as agronomy (or run the trafficability producer before it) - see `02-canonical-order.md`.
- Rebuild or patch the field map after zone commits, or read the field record through a getter each time.
- Emit a bounded `WORK_ORDER_PAUSED`-style notice (or pause the order with `field not trafficable` and an enabling tool) on the queued skip path.
- Use one trafficability authority for dispatch and resume gates.
- Feed `observedConditionsForOrder` through the same climate-aware weather resolver as agronomy.
