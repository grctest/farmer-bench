# 3. Best and worst conditions.

## Scope

Best is a full, cool tank bought in bulk tiers before a busy field week and a thawed, accessible water point; worst is a tank near the 5 L reserve during harvest, an elevator emergency fill at +20c/L, a frozen stock-water source, or a flood-damaged pump. Verify the persisted state and weather are consumed, and observation publishes tank level, reserve, price and freeze forecast before the agent runs dry or stock freezes.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Bulk tiers are applied by the live delivery path | `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (`1000`→5%, `500`→2%) → `fuelDeliveryCostCents` → `scheduleFuelDelivery` | source-verified | Passes. 500 L → 2% off (base+15); 1000 L → 5% |
| Elevator fill applies +20c/L | `refuel` `source='pump'` → `dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` | source-verified | Passes; no caller price accepted |
| Near-reserve worst case | `fuelBurnAgainstReserve` keeps `>= 5 L`; `dry` pauses the order; `lowFuelReserveObservation` sets `FUEL_RESERVE_LOW` | source-verified | Passes; the agent cannot burn the reserve |
| Frozen stock water worst case | `waterFreezeFraction(tMinC, heated)` = 1 at `<= -15 C`, 0.75 at `<= -5 C`, 0 heated; `waterSystemStatus` scales supply | source-verified + in-process | Passes: at day-1 opening weather the herd is already `0.28` frozen with 0 reserve |
| Flood-damaged pump worst case | `applyFloodAssetExposure` damages unprotected structures/machines/assets on an open flood night; `waterSystemStatus` reports failed pump ids | source-verified | Passes for infrastructure `pump`; the `water_system` structure itself is handled only by condition (FTW-02) |
| Observation publishes tank level, reserve, price, tiers | `buildObservation.fuel` (`src/farmbench/engine/observe.ts:380-430`) | source-verified | Passes for level/reserve/price/tiers; does **not** publish tank condition or a water block (FTW-11) |
| Observation publishes freeze forecast before stock freezes | `observe-alerts.ts:2076` reads persisted `herd.waterQuality.frozenFraction`; `RESERVE_REPORT_INPUT.tMinC = 10` | source-verified | **Fails** — freeze readout is stale/static unless a paid water test wrote it (FTW-06) |
| Weather drives stock-water freeze during the tick | `waterAvailabilityForHerd` uses live `weatherForRunDay(...).tMinC` | source-verified | Passes |

## End-to-end trace

- **Exposed**: `refuel` (level append), `manage_water_ops` action `status`/`trough`/`heater`, `get_structure_status`, `buildObservation`.
- **Reachable**: all read tools are phase `*`; `refuel`/`manage_water_ops` are `M/A/E`; a freezing day is a normal calendar state.
- **Executed**: `scheduleFuelDelivery` computes `price = (quote + 15) * (1 - tier)` and prepays; `waterSystemStatus` reads `weatherForRunDay`; the herd tick computes `waterAvailability` from the same weather.
- **Effective**: the agent sees a quote that includes the bulk ladder; a dry-order pause is real; a frozen/herd reserve produces health/yield pressure through `waterSufficiency`.
- **Observable**: low-reserve alerts and fuel block are published; freeze alert is only published after a persisted test (gap).
- **Settled**: delivery cost debits `prepaid_expenses` and credits `cash` once; the arrival debits `inventory` and credits `prepaid_expenses` once.
- **Repeatable**: the same tier ladder prices any later bulk order; the same weather drives every water read.

## Findings

- FTW-06 (Medium), FTW-07 (Medium quote/charge floor), FTW-11 (Low).

## Status

- Evidence class: `source-verified` + in-process source evaluation
- Runtime probe: not performed
- Outcome: **partially functional** — worst-case fuel/water gates exist; the pre-freeze observation forecast is stale.
