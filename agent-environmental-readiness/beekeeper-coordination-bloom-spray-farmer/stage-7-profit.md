# Stage 7 — Profit

A fixed-seed 365-day year does not reward coordinating with sprayers or punish careless bloom spraying in any economically meaningful way. The reference year is unprofitable on every published seed, there is no 365-day beekeeper-coordination driver or scenario, and because the bee-hazard yield factor is a placeholder and standing is outside NAV, no amount of coordination can move the score. The only material cash consequences of this lens are the hive-value/honey debit from drift exposure and optional pollination-contract revenue — neither of which is changed by notification.

## What works

- The 365-day clock and scoring run: 4 phases × 365 days = 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) with dual-basis scoring (`scoring.ts#scoreFarmRun`). The apiary system runs in the standard system set every tick (`systems.ts:16,168`). [[lat.md/simulation#Phase clock]]
- Honey and pollination can settle cash: `beekeeperFallout` standing is applied (`bees.ts:1068-1081`), pollination contracts settle `feeCentsPerHive * fulfilledColonies` to the ledger (`:991-1019,1032-1050`), and hive value is recomputed from colony health/population (`:935-940`). Honey grading, extraction and buyer-channel gates are live (`apiary-quality.ts#honeyGrade`, `#extractionLabour`, `#buyerChannelGate`; [[lat.md/enterprise-economics#Apiary quality]]).
- The apiary loop is reachable through tools: `manage_bees` place/feed/water/treat/requeue/split/reposition/grade/extraction/storage/forage (`registry-livestock-bees-actions.ts:41,207,343,377,621,754,988,1117,1145,1227,1287`), apiary contracts and honey harvest (`registry-apiary-contracts.ts`, `registry-apiary-harvest.ts`), and sprayer hygiene (`registry/sprayer-hygiene.ts`). [[lat.md/tool-plumbing#Tool plumbing#Bees and apiary]]

## What is broken or missing for an AI agent

- **No fixed seed is profitable.** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3); `profitable: false` on all three, one harvested crop lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed costs/yields need external calibration and no profitability floor is enforced. An apiary-only persona cannot clear a profitability bar that no driver clears.
- **Coordination cannot move NAV.** `notifyPollinators` is notice-only (stage 5), `beeHazardYieldFactor` always returns 1 (stage 6), standing is explicitly non-NAV (`registry/community.ts:114`), and `feeDockShare` is never applied (stages 5–6). A coordinator and a careless bloom sprayer with the same placements and spray schedule settle the same cash and score.
- **No scenario or driver exercises the lens.** `apiary_season_loop` runs only `manage_bees action:inspect` (`runner/lifecycle-drivers.ts:605-612`) over the 14-day `apiary-fortnight` scenario (`runner/scenario-library.ts:113-119`). It never places hives, sprays bloom, notifies pollinators, sets contracts or harvests honey, and it is not a 365-day year. There is no beekeeper-coordination baseline to compare against.
- **The only consequential lever is avoidance, not coordination.** Moving hives out of `spray_adjacent` (`manage_bees reposition`, `registry-livestock-bees-actions.ts:988-1061`) avoids the 10% drift roll (stage 4), but relocation costs cash and applies move-stress health loss, and the agent has no pre-spray signal telling it when to move (stage 1). The profitable-looking play — coordinate, keep hives, keep nectar — is mechanically unavailable.
- **Runtime unavailable.** Intended `--seed 1` dispatcher / `apiary_season_loop` probes failed with environment-injected EIO on `src/**` reads (see folder README), so no live profit figure could be reproduced for this scenario; the baseline artifact is the only profit evidence.

## How to fix

- Land F-01, F-02 and F-04 first so notified coordination changes standing, fee dock, exposure and yield; then add a `beekeeper_bloom_coordination` 365-day driver/scenario that places hives `near_bloom`, schedules a flowering spray, notifies before it, and harvests honey, publishing its score band.
- Add a fixed-seed counterfactual (same seed, same spray calendar): notified + relocated vs unnotified + adjacent. Assert the coordinated arm has higher colony health, higher beekeeper standing, a non-debited honey lot and higher NAV; require the gap to survive harvest settlement, not just notice state.
- Rebalance fixed draw/rent/capital or apiary yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]]); this is the shared external-data gap across all personas, but this lens needs it before any coordination edge can be observed in the score.
- Add a non-NAV standing score hook or a priced `feeDockShare` so the standing dock is economically legible to the agent and to scoring ([[lat.md/scoring#NAV and outcomes]]).

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json` (seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`); `README.md:3-7`; `clock.ts#PHASE_WINDOWS`; `calendar.ts#TICKS_PER_CROP_YEAR`; `scoring.ts#scoreFarmRun`; `systems.ts:16,168`; `bees.ts:935-940,991-1019,1032-1050,1068-1081`; `runner/lifecycle-drivers.ts:605-612`; `runner/scenario-library.ts:113-119`; `registry/community.ts:114`. Runtime probe unavailable (environment EIO), see folder README.
