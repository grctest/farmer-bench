# Stage 3 — Feed shortfall (winter-colony-survival)

**Intent.** Does the day-60 ration penalty / feed-tick countdown really weaken colonies?

**Source-verified chain.** `bees.ts:924-926` computes `calibratedRationKg = winterFeedRationKg(rules.winter_feed_target_kg=15)`. Outside the nectar season, each tick consumes `rationKg/winterPhaseCount` from honey then syrup and accumulates `winterFeedDeficitKg` (`:1240-1264`). `bees-winter-storage.ts#settleApiaryWinterAndStorage:14` then:
- assesses the deficit at `day === 365 && night` (autumn) and `day === nectarSeasonStartDay (60) && night` (spring), subtracting `shortfallFraction*100` health and proportionally population (`:56-70`);
- computes `feedEtaTicks` via `beeFeedTicksRemaining(colony.honeyKg + syrupReserveKg, dailyRationKg)` (`:72-76`) and applies `starvationHealthPerTick=0.25` plus a 0.2 % population decline once ETA ≤0, up to 28 grace ticks (`:77-88`).

`operational-rule-helpers.ts#beeFeedTicksRemaining:78` is a real floor-division countdown (infinite when daily feed is 0). `apiaryAlerts` warns when ETA < 56 ticks (`bees.ts:802-812`). `manage_bees action:feed` (`registry-livestock-bees-actions.ts:361-389`) books syrup and writes the ETA.

**Verdict:** real state mutation and settlement, not a notice. No finding at this stage.
