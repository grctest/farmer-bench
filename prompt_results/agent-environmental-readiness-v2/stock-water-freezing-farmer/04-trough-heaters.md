# Stage 4 - Heated troughs

Design basis: `lat.md/land-water.md#Water operations`, `lat.md/land-water.md#Farm utilities`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`.

## What works (source-verified)

- `src/farmbench/engine/water-operations.ts#installTroughHeater` (lines 544-576) is a real paid action: it refuses an unknown herd, an already-heated herd (`ALREADY_CONTAINED`), more than 16 heated troughs (`RECORD_CAP_EXCEEDED`) or insufficient cash, debits `TROUGH_HEATER_COST_CENTS` (3,500) to `repairs` and persists the herd id in `extendedSystems.waterOps.heatedTroughs`.
- The `manage_water_ops action=heater` wrapper (`tools/registry/water-operations.ts` lines 186-214) also stamps the herd's `waterQuality.heated = true` and `frozenFraction = 0`, and returns `{herdId, heated: true, frozenFraction: 0}`.
- The heater is honoured by the live herd tick: `heatedTroughs.includes(herd.id)` feeds both `thermalReserveForHerd` (`livestock-tick.ts` line ~844) and `waterAvailabilityForHerd` (`livestock-tick-helpers.ts` lines 231-232), so a heated herd's freeze share really goes to zero and intake/mortality recover.
- `heat_paddock_water` (`tools/registry/housing.ts` lines 969-1025, tool entry lines 1305-1316) is a priced 2,500-cent paddock-level heater that opens the rotation gate for that paddock.

## Gaps for an agent

- No operating cost, power dependency, maintenance or failure. A heater works for free forever after installation; a grid outage or failed pump does not stop it (`installTroughHeater` never consults `powerAvailable` or `infrastructureKindFactor`). Prior finding M1 remains.
- Heating is permanent and the cheapest permanent route is not the heater: `manage_livestock action=water waterAction=thaw` costs 1,800 cents once (`WATER_THAW_CENTS_PER_HOUR` x `WATER_THAW_HOURS`) and sets `waterQuality.heated = true` with no expiry (`registry-livestock.ts` lines 2291-2356), and a fill with the caller flag `heated: true` is free (`registry-livestock.ts` lines ~2482-2486; `heated` is in every fallback schema via `ENV_READINESS_HANDLER_ARG_KEYS`/`V3_HANDLER_ARG_KEYS`). Nothing ever clears the flag - the Night tick preserves `waterQuality` and only rewrites `frozenFraction` (`livestock-tick.ts` lines 308-316). The 3,500-cent heater is strictly dominated (finding SW-1).
- The 16-trough cap is a bare literal duplicated in the invariant (`invariants-extra.ts` line ~1342); the cap failure returns no used/max data and status publishes the whole list with no capacity, so an agent cannot rank herds or see headroom (finding SW-13).
- Paddock heating is not scoped: `stockWaterHeated` treats *any* heated paddock as heating every herd's trough (`water-operations.ts` lines ~179-184), while the intake path ignores paddock heating entirely (finding SW-3).

## Verdict

**Functional but economically broken**: the heater mutates water state and is priced at installation, but a cheaper permanent alternative dominates it and it has no operating reality.
