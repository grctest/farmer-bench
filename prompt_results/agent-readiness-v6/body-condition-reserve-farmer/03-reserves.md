# 66 Stage 3 — Reserves (feed/water top-ups, quality, freeze, valuation)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `manage_livestock action=feed{inventoryLotId, quantityKg,…}` / `action=water` via `manage_water{quantityL}`; `action=reserves` read | `tools/livestock/registry-livestock.ts:489,2000,2325-2357`; `registry-livestock-depth.ts:208-234` |
| Registration | `manage_livestock` (81), `manage_water` (81.2), both livestock-gated | `tools/livestock/livestock.ts:86,140` |
| Handler | Feed: lot must exist, unit kg, ration-allowed SKU, safe-integer qty ≤ lot; debits lot(s), credits `feedReserveKg` (minus sorting waste) + value (hazard/layer adjusted), stamps `feedQuality` from value/kg. Water fill: safe-integer, capped at one current-day need (×1.5 drought) minus held → `VALIDATION_ERROR{maximumFillL,heldWaterL,dailyNeedL}` | `registry-livestock.ts:511-562,788-899,2319-2357` |
| Mutation | Feed reserve **uncapped** accumulation (only lot bound); water reserve capped per fill. Both blocked appropriately: feed when `stockWaterOutage` → `WATER_EMPTY{enablingTool:manage_water_ops}` (registered tool, verified); water fill requires working source (lat + handler paths) | `registry-livestock.ts:497-507,898-930` |
| Night caller | Consumption in tick `updateLivestock`: feed/water consumed min(reserve, need), value consumed pro-rata; freeze reduces usable water via `waterAvailabilityForHerd` | `engine/livestock.ts:247-299`; `livestock-tick-helpers.ts:208-218` |
| State | `feedReserveKg, feedReserveValueCents, waterReserveL, feedQuality{qualityScore<−value/kg vs nominal}, waterQuality{frozenFraction, heated}` | as above |
| Observation | `reserveQualityReport`: quality from value/kg (≥90% of 30c/kg →1, floor 0.5), frozen fraction (≤−15°C→1, ≤−5→0.75, heated→0), usable kg/L, days remaining (999 sentinel unbounded), alerts | `engine/livestock-reserves.ts:64,69-99,102-112,297-350,352` |
| Ledger/NAV | Feed consumption posts `feed` debit/`inventory` credit at Tick (finalizeHerdTick:674-692); nominal stored-feed value 30c/kg is the quality/valuation anchor, not a mint (lots carry paid value) | `engine/livestock-tick.ts:670-693` |
| Evidence class | source-verified | — |
| Gate verdict | **Mostly functional; reserves-read caller-weather gap** | below |

**Caller-weather gap (new):** `action=reserves` handler
(`registry-livestock-depth.ts:208-234`) takes `tMinC` from caller input
(fallback `dailyWeather(seed, day)` in try/catch, else 10) and
`heatedWater` from caller boolean — while `get_herd_status` derives both
(`weatherForStateRead` + `waterSystemStatus.heaterEffective`,
`foundation.ts:274-342`). Same herd can report different frozen/usable
water via the two reads. Report-only (no settlement), but persona reads
`reserves` as the reserve truth.

## Gates

- **Exposed/Reachable: Pass.** **Executed: Pass** (feed/water mutations live, caps correct for water, lot-bound for feed).
- **Effective: Pass** — top-ups change next-tick sufficiency/mortality (05);
  quality discounts and freeze fractions enter usable reserves in tick, not just display.
- **Observable: Partial** — herdStatus derived read is honest; `reserves` read can be forged by caller args (66-M3).
- **Settled/durable: Pass** — consumption value posts once per tick (ledger in finalize).
- **Repeatable: Pass** — feed/water refills repeatable; water cap prevents stockpile beyond a day (by design), feed stockpiles allowed.

Finding → **66-M3** (reserves read caller weather).
