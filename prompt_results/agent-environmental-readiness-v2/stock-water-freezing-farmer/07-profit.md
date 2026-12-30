# Profit

## Scope

Does a fixed-seed 365-day year reward heater and reserve planning and punish
frozen water through thirst and mortality, or is it cosmetic?

## Method

- Fixed seed `1`; `createRun({ seed: '1', spatial: { gridEnabled: false }, livestockDetail: 'herd' })`;
  `createSession` + `invokeTool` through the real dispatcher.
- A 20-head `beef_cow_calf` herd was injected into the standard opening farm
  with feed funded for the year, a `water_system` present, and a water reserve
  topped up through `manage_water action=fill` after each phase.
- `end_phase` / `end_day` (to close the runner's reflection window) drove the
  days with the `climate` + `livestock` + `finance` system subset. The full
  standard system set costs ≈1.4 s per tick, so a complete 365-day standard
  run was not feasible in this pass.
- Cost of the two interventions: trough heater 3,500 c one-time;
  `heat_paddock_water` 2,500 c; `checkStockWater` ice-breaking 600 c per
  round; `manage_water thaw` 1,800 c.

## Runtime evidence (`runtime-probed`, seed `1`)

### One hard-freeze Night (day 279, −7.3 °C), 20 beef, 4 ticks

| Reserve at 09:00 | Heater | Health | Condition | Head | End water |
|---|---|---|---|---|---|
| 1500 L | no | 95.63 | 4.79 | 20 | 474.61 |
| 1500 L | yes | 99.37 | 5.00 | 20 | 0 |
| 600 L | no | 85.99 | 4.66 | 20 | 189.84 |
| 600 L | yes | 85.73 | 4.61 | 20 | 0 |

The freeze is real and consequential: at a one-day drought reserve it costs
≈4.4 health points in a single Night; the 3,500 c heater avoids almost all of
it. At a sub-day reserve, the heater does **not** save the herd — water volume
is the binding constraint.

### Winter window (day 260 → 365, top-up after each phase)

| Strategy | End head | End health | Cash delta vs start |
|---|---|---|---|
| heated + fill | 4 / 20 | 0 | −1,726,065 |
| unheated + fill | 3 / 20 | 0 | −2,045,277 |
| heated, no fill | 0 / 20 | 0 | −3,067,748 |
| unheated, no fill | 0 / 20 | 0 | −3,074,510 |

Heating + water retained one more head and ≈319 k cents less movement over
the window than unheated + water. The no-fill arms lost the whole herd.

### 365-day minimal run (day 1 → death)

| Strategy | First health drop | Death day |
|---|---|---|
| unheated + top-up | day 93 (heat, not water) | day 301 |
| heated + top-up | day 93 | day 309 |

This is confounded by summer heat stress on the isolated, unsheltered herd,
so it is directional only: the heater delayed death by 8 days.

### Fill deadlock (the economic killer)

A herd watered once per day drains its one-day reserve to exactly zero at the
end of the day. On the next morning `stockWaterOutage` sees
`waterReserveL <= 0` and `manage_water action=fill` returns `WATER_EMPTY`. In a
fixed-seed probe the herd was refused a fill on 50 consecutive days and died on
day 52. The agent's only workaround is to refill multiple times per day
(3–4 fill calls) to keep the reserve strictly above zero.

## What works

- Frozen water is not cosmetic: it feeds `waterSufficiency` → condition,
  health and mortality on the nightly tick.
- The heater has positive expected value at a one-day reserve (3,500 c vs a
  measurable health hit and eventual mortality), and the one-day fill cap
  makes the reserve schedule genuinely matter.
- No-fill strategy loses the whole herd in the winter window.

## What is broken or missing for an AI agent

1. **"Reserve planning" is not a strategy the engine offers** (F-06): the fill
   cap is exactly one current-day need, so the agent cannot hold a multi-day
   buffer. Combined with F-02, a single missed top-up permanently kills the
   drinking-water path.
2. **The profit effect via production is small for beef** (head value only
   writes down on death) and the health penalty shows up first as a condition
   drift; only dairy/egg output has a direct yield term. For this lens that
   means the primary reward is mortality avoidance, not a visible revenue
   loss.
3. **The `thaw` exploit** (F-05): 1,800 c buys a permanent
   `waterQuality.heated = true`, making the 3,500 c heater strictly dominated
   and permanently removing the freeze hazard from the game.
4. **The rotation gate refusal is a `HARNESS_ERROR`** (F-01), so any attempt to
   manage a frozen paddock in a scored run is a harness fault rather than a
   priced decision — it can invalidate an otherwise good run.
5. A full standard-mode 365-day economic comparison (NAV, holding vs
   liquidation) was not executed; the numbers above come from the
   livestock/water/climate loop with an injected herd. The relative direction
   is supported; the absolute NAV effect is unmeasured.

## Fixes

- Fix F-02 (fill deadlock) and reconsider F-06 (raise the reserve cap to a
  published multi-day limit such as 7 days, or expose a `reserveTargetDays`
  argument).
- Fix F-05 (thaw should be one day) so the 3,500 c heater remains the durable
  choice.
- Fix F-01 so frozen-paddock rotation is a normal priced refusal.
- Add a standard-system regression scenario that seeds a herd, waterfalls a
  hard freeze, and asserts `heater` reduces mortality/value write-off relative
  to unheated.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: single Night at day 279 (4 variants), winter window day
  260–365 (4 variants), 365-day minimal run (2 variants), 100-day fill loop
- Outcome: **mechanics are consequential; the economic loop is sabotaged by
  the fill deadlock and the thaw exploit**

