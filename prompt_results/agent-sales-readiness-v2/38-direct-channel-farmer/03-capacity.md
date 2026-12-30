# Stage 3 — Capacity

Does `directCapacityRemaining` cap daily sales, with over-capacity attempts
rejected?

## Live caller chain

- `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` computes
  `max(0, dailyCapacityUnits - soldToday)`.
- `sell_direct` calls it at
  `src/farmbench/tools/registry/market-channels.ts:1036` to gate the sale
  (`remaining < channelQuantity - 1e-9` → `CAPACITY_EXCEEDED`), at line 1046 to
  report the remaining value in the rejection, and at lines 1243 / 1498 to
  report `remainingCapacity` on a successful sale.
- The daily counter is a single channel-wide total: `directSales` is reset when
  the tracked day/year is stale (line 997-999) and `channelSoldToday` sums every
  `channel:` bucket for the day (lines 1005-1012). So the 600-unit cap on
  `direct_csa` is per channel per day, across crops, as documented.
- The writer key is `directSalesCounterKey(channelId, crop, saleUnit)` plus
  `:${yearIndex}:${day}` (line 1001).

## Runtime evidence (seed 1)

Over-capacity attempt against a 600-unit channel (probe
`probe-direct-channels.seed1.ts`, label `capacity_after_600`):

```json
{"fillCode":"OK","fillRemaining":0,
 "overCode":"CAPACITY_EXCEEDED",
 "overData":{"channel":"direct_csa","crop":"corn","requested":1,"remaining":0,
             "reason":"channel daily capacity is filled for this channel and day",
             "enablingTool":"end_day"}}
```

The fill of 500 (after 100 earlier sell) returned `remainingCapacity: 0`, and the
next 1-bu attempt was rejected before any state change. On the next day the
counter resets (`capacity_read_next_day_unfiltered`: `soldToday: 0`,
`remainingCapacity: 600`). A fresh 601-bu attempt against an empty channel is
also refused (`CAPACITY_EXCEEDED`, remaining 600).

## What is broken or missing

### 1. Crop-filtered `remainingCapacity` is wrong (HIGH)

`get_market_channels` (`src/farmbench/tools/registry/quotes.ts:316-337`) builds
`counterKey = directSalesCounterKey(channel.id, channelCrop, saleUnit)` — **no
`:yearIndex:day` suffix** — then reads `directSales[counterKey] ?? 0`. The sale
writer stores the count under the suffixed key, so a crop-scoped read always
reports `soldToday: 0` and the full `remainingCapacity`.

Probe (`probe-direct-channels.seed1.ts`):

```json
{"label":"read_after_sale_crop_filtered","soldToday":0,"remainingCapacity":600,
 "counterKey":"direct_csa:corn:bu"}
{"label":"read_after_sale_unfiltered","soldToday":100,"remainingCapacity":500}
```

An agent planning its next sale on one crop is told the 600-unit cap is unused
after it already sold 100. The gate itself still enforces the cap correctly; only
the scoped readout lies.

**Fix.** In `quotes.ts#getMarketChannels`, build the reader key the same way as
the writer:
`` `${directSalesCounterKey(channel.id, channelCrop, saleUnit)}:${state.clock.yearIndex}:${state.clock.day}` ``.
The `sameDay` guard already protects against yesterday's entries.

### 2. `CAPACITY_EXCEEDED` points at the wrong tool (MEDIUM)

The rejection envelope's `enablingTool` is `'end_day'` (`market-channels.ts:1052`).
`end_day` **only closes the reflection window**; outside reflection the dispatcher
returns `NOT_IN_REFLECTION`. The tool that actually advances the day is
`advance_one_day`.

Probe (`probe-direct-channels-3.seed1.ts`):

```json
{"label":"capacity_exceeded_enabling","code":"CAPACITY_EXCEEDED",
 "data":{"enablingTool":"end_day","remaining":600}}
{"label":"advice_tool_end_day_attempt","code":"NOT_IN_REFLECTION",
 "data":{"reason":"NOT_IN_REFLECTION",
         "skippedDay":{"enablingTool":"advance_one_day"}}}
{"label":"real_day_advance","code":"OK","day":2}
```

An agent that follows the error's `enablingTool` hits a dead end.

**Fix.** Set `enablingTool: 'advance_one_day'` on the `CAPACITY_EXCEEDED`
envelope (`market-channels.ts:1052`).

## Evidence table

| Check | Evidence class | Result |
|---|---|---|
| `directCapacityRemaining` gates the live sale path | `source-verified` (`market-channels.ts:1036`) | pass |
| Over-capacity attempt rejected with `CAPACITY_EXCEEDED` | `runtime-probed` (seed 1, fill 600 then +1) | pass |
| Daily counter resets on a new day | `runtime-probed` (seed 1, next-day read 0/600) | pass |
| Cap is per channel across crops | `runtime-probed` (seed 1: sell 500 corn, sell 500 soybean → `CAPACITY_EXCEEDED`) | pass |
| Crop-scoped `soldToday` / `remainingCapacity` accurate after a sale | `runtime-probed` (seed 1) | **fail** |
| `CAPACITY_EXCEEDED` names a usable advancing tool | `runtime-probed` (seed 1, `end_day` → `NOT_IN_REFLECTION`) | **fail** |

