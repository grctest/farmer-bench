# Stage 3 — Feed shortfall

## Scope

Day-60 ration penalty, `beeFeedTicksRemaining`; does running out of feed actually kill or weaken colonies?

## Design intent

- `lat.md/livestock.md#Apiary#Winter ration and honey storage` — the calibrated 60 lb/hive reserve is the winter ration basis; a ration shortfall is a real loss driver.
- `lat.md/nutrient-herd-detail.md` — reserves are derived from state and drive mortality, not caller-supplied flags.

## Source trace (source-verified)

- `src/farmbench/engine/bees.ts#winterFeedRationKg` ignores `winter_feed_target_kg` and returns `calibratedWinterRationKg()` = `60 lb / 2.20462 = 27.216 kg` (`calibrated-livestock.ts#calibratedWinterRationKg`). The catalog's 15 kg value is now advisory only, matching the other post-remediation note.
- `src/farmbench/engine/bees.ts#createApiarySystem` consumes `calibratedRationKg / winterPhaseCount` each off-season tick (nectar season `nectar_season_start_day..end_day` = 60..240, so 736 off-season ticks). Honey is drawn first, then syrup; the shortfall accumulates in `winterFeedDeficitKg`.
- `src/farmbench/engine/operational-rule-helpers.ts#beeFeedTicksRemaining` floors `reserveKg / dailyFeedKg` (returns `Infinity` when daily need is 0). Both the tick and `manageBeesFeed` use the same formula, so the published ETA matches the consumption clock.
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`:
  - computes `feedEtaTicks` for the next readout;
  - increments `starvationTicks` while `!inNectarSeason && feedEtaTicks <= 0 && starvationTicks < starvationGraceTicks`, losing `0.25` health and `0.2%` population per tick (`WINTER_STARVATION_HEALTH_PER_TICK`, `WINTER_STARVATION_GRACE_TICKS = 28` in `bees.ts`);
  - applies the **day-365 autumn settlement** and **day-60 spring settlement**: `shortfallFraction = min(1, winterFeedDeficitKg / calibratedRationKg)`; health loses `shortfallFraction * 100` points and population loses `shortfallFraction`; deficit and starvation counters reset.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesFeed` adds syrup to `syrupReserveKg`, consumes the inventory lot, books the feed ledger entry, and returns `beeFeedTicksRemaining` and `winterRationKg`.
- `src/farmbench/engine/bees.ts#apiaryAlerts` emits a feed ETA alert under 56 ticks and a dearth alert past the grace window.

## Runtime probe (fixed seed `1`)

**Day-60 settlement** — one newly established colony with no feed, credits defaulted, ticks day 1..61:

```text
day  1: health 80, pop 20000, deficit 0.0, eta 0
day 10: health 95, pop 18831, deficit 1.5, starvationTicks 28 (cap)
day 30: health 100, pop 18671, deficit 4.4
day 59: health 100, pop 18439, deficit 8.7
day 60 (night): health 68, pop 12545, deficit reset 0
```

8.7 kg of shortfall against the 27.2 kg ration produced `shortfallFraction ~0.32`: −32 health points and −32% population at the day-60 night settlement. Running out of feed demonstrably weakens colonies.

**Managed feeding** — four colonies fed 30 kg syrup each at day 30:

```text
feed B-001..B-004: OK, beeFeedTicksRemaining = 202 at feed time
winterFeedDeficitKg stayed 0 through day 365; survivors reached winter with
full reserve and were then rolled by the winter curve.
```

Feeding also works through the real `order_input` path (the 160 kg order came back `PARTIAL_FILL`; the agent must read the delivered quantity before feeding all colonies).

## What works

- The live ration matches the calibrated 60 lb/hive band.
- Feed ETA is consistent between the feed tool and the tick.
- Deficit accumulation is persisted and both settlements (day 60 and day 365) are state-mutating and consequential.
- `manage_bees feed` is priced, ledger-balanced, and reduces inventory.

## What is broken or missing

1. **Per-tick starvation damage stops after 28 ticks (Low).**
   `starvationTicks` only increments below `WINTER_STARVATION_GRACE_TICKS`, and the deficit settlement is the only later consequence. A colony that runs dry at day 241 loses 7 health points and ~5.5% population for the rest of winter until the day-365 settlement. That is intentional as a pre-settlement signal, but it makes mid-winter feed interruptions look almost harmless in the daily readout.
   *Fix:* if continuous attrition is desired, reset `starvationTicks` only when fed rather than capping the debit, or scale `winterFeedDeficitKg` continuously into health. Otherwise document that the cap is the grace-window gate.

2. **`manageBeesFeed` splits the winter ration across all off-season ticks, but the feed ETA is shown year-round (Low).**
   This is the same seasonal-signal issue as Stage 1: a summer harvest to zero honey reads as a zero-tick winter feed ETA.
   *Fix:* suppress or qualify the feed alert outside the off-season.

3. **No warning that `order_input` can partially fill (Low).**
   The agent requested 160 kg and received a partial fill; the probe only noticed by checking inventory. The order result carries the fill state, so this is a usability note, not a code defect.

## Stage verdict

**Live.** Running out of feed weakens colonies at the day-60/day-365 settlements and via the capped per-tick starvation debit; feeding through the public tool raises reserve and the published ETA tracks it.

## Evidence

- `source-verified`: `bees.ts#winterFeedRationKg`, `#createApiarySystem` ration section; `bees-winter-storage.ts#settleApiaryWinterAndStorage`; `operational-rule-helpers.ts#beeFeedTicksRemaining`; `registry-livestock-bees-actions.ts#manageBeesFeed`.
- `runtime-probed`: seed `1`; day-60 deficit probe and 365-day fed arm.
- `unit-test`: `tests/unit/engine/bees-w7-environmental.test.ts` — "an empty feed reserve weakens a winter colony within a week".
