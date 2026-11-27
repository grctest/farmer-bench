# Stage 1 — Orientation

The agent needs to see active events and the current evening close before deciding to sell into a spike.

## What works

- `get_events_summary` is registered (`tools/registry/events.ts:202`) and summarizes `state.events` with stage/magnitude via `summarizeEventBreadth` (`events-breadth.ts:159-181`).
- Market price reads are public (`tools/registry/observe.ts:746,1324`), and the default observation publishes a `saleableLots` slice with `basePriceCentsPerUnit`, `netQuoteCentsPerUnit` and `enablingTool:'sell_spot'` (`observe-views.ts:325-375`), so an elevated close is visible beside a saleable lot.
- Observation alerts include active events with name/severity/expiry (`observe-views.ts:1646-1663,1676-1683`).

## What is broken or missing for an AI agent

- The event alert carries only name/severity/expiry and **no `magnitude`, affected crops, current quote or `enablingTool:'sell_spot'`** (`:1677-1683`), so the default view does not connect "price spike" to the sale lever.
- `PROFIT_OPPORTUNITIES` has no spike-sale entry (`profit-opportunities.ts:16-300`); the `sell_spot` opportunity (`:308-313`) is generic and does not mention spikes.
- Alert lifetime is inconsistent with pricing: observation filters `expiresAtTick >= clock.ticks` (`observe-views.ts:1648`) while `isEventActive` uses `<` (`events.ts:101-111`), so a 1-tick spike is advertised active for one tick after pricing stops treating it as active.

## How to fix

- Add `magnitude`, affected crops, `eveningCloseCents` and `enablingTool:'sell_spot'` to event alerts; add a spike-sale opportunity gated on an active spike plus a saleable lot; align the upper bound between `activeEvents` and `isEventActive`.

## Evidence

- `events.ts:101-111`; `events-breadth.ts:159-181`; `observe-views.ts:325-375,1646-1683`; `observe.ts`/`profit-opportunities.ts:308-313`; `tools/registry/events.ts:202`.
- Probe unrun (EIO); alert mismatch verified by source.
