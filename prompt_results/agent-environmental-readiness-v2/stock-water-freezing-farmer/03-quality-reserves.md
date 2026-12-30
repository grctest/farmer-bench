# Water quality and reserves

## Scope

`reserveQualityReport`, thirst tiers, and freeze-driven mortality.

## Relevant design and code

- `lat.md/nutrient-herd-detail.md` — "Reserves and mortality" (reserve coverage, thirst tiers, mortality).
- `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` (line 295), `thirstTierForShare` (below line 400), `conditionDrift`, `dailyMortality`, `reserveAlerts` (line 792).
- `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` (line 255), `settleMortality`.
- `src/farmbench/engine/livestock.ts#updateLivestock` (consumes only the usable share).
- `src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage` (line 1929).

## Runtime evidence (`runtime-probed`, seed `1`, day 279)

Single hard-freeze night from a 09:00 state, 20 beef cow-calf, 4 phases
(`end_phase` × 4), feed reserve funded:

| Herd water at start | Heater | End health | End condition | End water | Persisted frozen |
|---|---|---|---|---|---|
| 1500 L (one day's drought need) | no | 95.63 | 4.79 | 474.61 | 0.75 |
| 1500 L | yes | 99.37 | 5.00 | 0 | 0 |
| 600 L | no | 85.99 | 4.66 | 189.84 | 0.75 |
| 600 L | yes | 85.73 | 4.61 | 0 | 0 |

So `waterFreezeFraction` is not cosmetic: it propagates through
`waterAvailability → waterSufficiency → conditionDrift` and clamps health on
the same Night. The 600 L comparison shows the reserve cap problem: a heated
herd with less than a day of water is just as short as an unheated one.

Night notices produced (seed `1`, day 279):

- `STOCK_WATER_FROZEN` — "stock water frozen: only … L drinkable of … L needed; use heat_trough or thaw" (no `enablingTool`).
- `WATER_AVAILABILITY_LOW` — "drinkable water 25 %: intake and yield scale with it".
- `HERD_HUNGER_THIRST` — per-head thirsty count.

## What works

- `reserveQualityReport` correctly folds the freeze share, water-quality
  score and trough-sizing share into `waterQuality` and `usableWaterL`, and
  emits `water frozen` / `water under one day` alerts.
- The Night tick applies the reduced sufficiency to health, condition and
  mortality through the shared settlement path.
- Frozen water is preserved in the physical reserve, matching the design doc.
- `get_herd_status` (foundation.ts) derives the reserves with today's `tMinC`
  and the real heater state, so an explicit read is accurate:
  after `manage_water_ops action=heater`, it reported `frozenWaterFraction: 0`,
  `usableWaterL: 1000`, `alerts: []`.

## What is broken or missing for an AI agent

1. **The observation's `reserveQualityReport` is frozen at 10 °C** (F-03).
   `herdDecisionProjection` uses
   `RESERVE_REPORT_INPUT` (`observe-alerts.ts:3202`), so an agent that trusts
   `get_observation` sees `frozenWaterFraction: 0`, `waterDaysRemaining` and
   `waterShare` computed without freezing. Runtime: day 279 morning
   `nutrition.frozenWaterFraction: 0`, `waterShare: 0.527`,
   `thirstTier: "thirsty"`, while the same herd's `waterQuality.frozenFraction`
   after the Night is `0.75` and `drinkableSharePct` is `25`.
2. **`manage_livestock action=reserves` ignores the installed heater** (F-14).
   `registry-livestock-depth.ts` passes `heatedWater: input['heatedWater'] === true`
   rather than `waterSystemStatus(state, herd, ...).heaterEffective`. Runtime:
   after installing a heater it still returned `frozenWaterFraction: 0.75`
   and `alerts: ["water frozen", "water under one day"]`.
3. **The one-day fill cap destroys reserve planning** (F-06).
   `registry-livestock.ts#waterLivestock` rejects any fill above
   `dailyNeedL − heldWaterL` with
   `VALIDATION_ERROR "water reserve may not exceed one current-day need"`.
   The agent cannot hold more than a single day of water, so "reserve
   planning" is only "top up at least once per day". Runtime: a 525 L fill
   against a 975 L daily need was rejected.
4. **Refill deadlock at zero reserve** (F-02). `stockWaterOutage`
   (`livestock-husbandry.ts:1929`) returns true when
   `herd.waterQuality !== undefined && (herd.waterReserveL ?? 0) <= 0`, and
   `waterLivestock` returns `WATER_EMPTY` before ever reaching the fill.
   Runtime: a herd that drained to 0 on day 2 could never be refilled; the
   probe logged `WATER_EMPTY` for 50 consecutive days and the herd died on day
   52. (The normal 24 h top-up cycle hits exactly zero at the end of a day if
   the herd is watered only once per day.)
5. **Thirst tiers in the observation are computed from the unfrozen share**
   (part of F-03): `thirstTierForShare(usableWaterL / need)` at 10 °C.
6. **Health/mortality from water shortfall has no dedicated alert.**
   `WATER_AVAILABILITY_LOW` is a notice without `enablingTool`; it is not
   promoted to an alert in `buildObservation`.

## Fixes

- Use today's `tMinC` + `stockWaterHeated` in the observation nutrition block
  and in `reserveAlerts`; drop `DEFAULT_ALERT_T_MIN_C` from the live path.
- Allow multi-day reserves (remove or raise `maximumFillL` to a published
  multi-day cap) or explicitly document/disable the "reserve planning" claim.
- Gate `stockWaterOutage` on the water source (structure condition, failed
  pump/well) rather than on `waterReserveL <= 0`; expose a clear
  `enablingTool` for a genuine outage.
- Add `enablingTool` to `WATER_AVAILABILITY_LOW` and `STOCK_WATER_FROZEN`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: single Night at day 279 (4 variants), `get_herd_status`,
  `manage_livestock action=reserves`, 100-day `manage_water` fill loop
- Outcome: **settlement works; reporting is misleading and reserve
  management is deadlocked**

