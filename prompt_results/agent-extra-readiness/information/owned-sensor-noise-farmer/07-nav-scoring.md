# Stage 7 — NAV scoring

**Question:** does `sensorCapitalCents` bucket the capital at settlement rather than losing it?

## What works (source-verified)

- `src/farmbench/engine/scoring.ts#sensorCapitalCents` (lines 361–381) walks `state.sensors`, skips inactive devices, resolves each through `SENSOR_CATALOG.find(c.id === sensor.sensorId)`, and adds `definition.costCents` while the catalog lifetime has not expired (`compareInfoDates(current, expires) > 0` zeroes it). Unknown ids fall back to `sensorResidualCents(kind)` from `src/farmbench/engine/info-sensors.ts` (lines 272–284), which prices at or below catalog cost.
- **Live NAV bucket, not a dead helper.** `computeDetailedNav` calls it at `scoring.ts:817` and returns `sensors` at line 853; `breakdownNav` applies the bucket at line 905 and includes it in the total at line 964; `NavBreakdown` declares `sensors?: number` (line 79), `NAV_BUCKET_BASES.sensors = 'basis'` (line 137) and `NAV_BUCKET_PRODUCERS.sensors` names `sensors[] (purchased sensing hardware)`, `optIn: false` (line 198).
- **Agent-visible.** `src/farmbench/tools/registry/observability.ts#navComponents` (lines 1399–1426) publishes `sensors: nav.sensors ?? 0` in `get_nav_breakdown`, so the agent can inspect the line; `src/farmbench/engine/state/nav.ts#navFor` carries the same map as `bucketBases`.
- **Settlement basis.** `FORCED_LIQUIDATION_HAIRCUTS.sensors = 0.5` (scoring.ts line 1067) gives the forced-liquidation mark, so capital is retained but discounted only on the liquidation basis, consistent with `lat.md/scoring.md#NAV and outcomes`. The purchase debits cash via `payCash(..., 'equipment')` and credits NAV `sensors`, so it is NAV-neutral at purchase (before the forced haircut), not a free mint and not a pure loss.

## What is broken or missing

- **L1 (Low): full-cost cliff at expiry with no disposal posting.** `sensorCapitalCents` holds the entire `definition.costCents` up to the expiry day and drops to 0 the next day (lines 372–380). `payCash` debited an `equipment` asset account at purchase (`info-common.ts` lines 55–82), but no Night pass or tool posts a disposal/write-down when the device expires. The balance sheet can therefore carry a dead equipment asset while the NAV bucket reads zero. `sensorResidualCents` is only used as the unknown-id fallback (scoring.ts line 370); it does not implement depreciation.
- **F1 (Medium, observation-side):** the `sensors` NAV line is reachable via `get_nav_breakdown` but is not present in the main status view (`buildObservation`), which is the surface an agent reads every round.

## How to fix

1. Depreciate in `sensorCapitalCents`: multiply `definition.costCents` by remaining catalog life (or `sensorResidualCents(sensor.kind) * remainingLifeShare`) instead of a step to zero, preserving the no-mint bound.
2. Add a Night disposal posting for expired devices (debit accumulated depreciation / credit `equipment`) in the sensing Night path (`src/farmbench/engine/sensor-irrigation.ts#advanceSensorDriftNight` or the finance Night sweep), or fold the equipment purchase into a depreciable account so the ledger tracks the NAV curve.
3. Add the `sensors` component to the status view per `01-orientation.md`.

## Doc cross-reference

`lat.md/information-programs.md#Sensors and subscriptions` promises `sensorResidualCents` values an installed sensor at or below cost "preventing a purchase from minting NAV"; that bound holds. `lat.md/scoring.md#NAV and outcomes#Optional NAV buckets and settlement posting#Bucket producers and basis labels` requires every optional bucket to name a live producer; `NAV_BUCKET_PRODUCERS.sensors` does, so this is not a phantom bucket.
