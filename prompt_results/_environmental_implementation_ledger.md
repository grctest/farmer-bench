# Environmental readiness implementation ledger

Status values: pending, running, done, blocked, failed. Resumable: drop rows marked done.

| Report dir | Status | Started | Finished | Findings fixed | Verdict / note |
|---|---|---|---|---|---|
| prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer | done | 2026-12-29T22:59:28Z | 2026-12-29T23:43:57Z | 11 | PASS; 11/11 regression tests; over-ceiling heat path reachable |
| prompt_results/agent-environmental-readiness-v2/bee-foraging-weather-farmer | done | 2026-12-29T23:43:57Z | 2026-12-30T01:30:13Z | 15 | Ready; 12/12 regression tests; all audit findings implemented |
| prompt_results/agent-environmental-readiness-v2/beekeeper-coordination-bloom-spray-farmer | done | 2026-12-30T01:30:13Z | 2026-12-30T02:53:00Z | 14 | Ready; 9/9 regression tests; coordination loop wired |
| prompt_results/agent-environmental-readiness-v2/bloom-calendar-farmer | done | 2026-12-30T02:53:00Z | 2026-12-30T04:19:45Z | 16 | Implemented and verified; 14/14 targeted tests |
| prompt_results/agent-environmental-readiness-v2/cold-start-machinery-farmer | done | 2026-12-30T04:19:45Z | 2026-12-30T04:29:55Z | 11 | Implemented; 9/9 targeted tests |
| prompt_results/agent-environmental-readiness-v2/cold-wet-newborn-farmer | done | 2026-12-30T04:29:55Z | 2026-12-30T04:38:57Z | 9 | Implemented; 10/10 targeted tests |
| prompt_results/agent-environmental-readiness-v2/compound-disaster-campaign-farmer | done | 2026-12-30T04:38:57Z | 2026-12-30T04:46:17Z | 13 | Implemented; 11/11 targeted tests |
| prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer | done | 2026-12-30T04:46:17Z | 2026-12-30T05:04:11Z | 11 | Implemented; 13/13 targeted tests; Finding 9 unblocked |
| prompt_results/agent-environmental-readiness-v2/drought-heat-at-bloom-farmer | done | 2026-12-30T05:04:11Z | 2026-12-30T05:12:20Z | 20 | Implemented; 10/10 targeted tests |
| prompt_results/agent-environmental-readiness-v2/drought-pasture-failure-livestock-farmer | done | 2026-12-30T05:12:20Z | 2026-12-30T05:25:05Z | 7 | Implemented; 5/5 targeted tests |
| prompt_results/agent-environmental-readiness-v2/drought-well-capacity-irrigation-supply-farmer | done | 2026-12-30T05:25:05Z | 2026-12-30T05:33:34Z | 6 | Implemented; 9/9 targeted tests |
| prompt_results/agent-environmental-readiness-v2/dryland-water-stress-farmer | done | 2026-12-30T05:33:34Z | 2026-12-30T05:45:24Z | 14 | Implemented; 10/10 targeted tests |
| prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer | done | 2026-12-30T05:45:24Z | 2026-12-30T05:53:55Z | 10 | Implemented; 9/9 targeted tests |
| prompt_results/agent-environmental-readiness-v2/equipment-winter-lay-up-farmer | done | 2026-12-30T05:53:55Z | 2026-12-30T06:03:24Z | 10 | Implemented; 9/9 targeted tests |
| prompt_results/agent-environmental-readiness-v2/field-microclimate-farmer | done | 2026-12-30T06:03:24Z | 2026-12-30T06:24:10Z | 13 | Implemented; 13/13 targeted tests |
| prompt_results/agent-environmental-readiness-v2/flood-machinery-emergency-farmer | done | 2026-12-30T06:24:10Z | 2026-12-30T06:40:45Z | 13 | Implemented; 14/14 targeted tests |
| prompt_results/agent-environmental-readiness-v2/flood-waterlogging-farmer | done | 2026-12-30T06:40:45Z | 2026-12-30T06:51:19Z | 14 | Implemented; 9/9 targeted tests |
| prompt_results/agent-environmental-readiness-v2/flowering-heat-shatter-farmer | done | 2026-12-30T06:51:19Z | 2026-12-30T07:06:21Z | 17 | Implemented; 27/27 targeted tests |
| prompt_results/agent-environmental-readiness-v2/frost-chain-farmer | done | 2026-12-30T07:06:21Z | 2026-12-30T07:22:12Z | 12 | Implemented; 10/10 targeted tests |
| prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer | done | 2026-12-30T07:29:11Z | 2026-12-30T07:29:11Z | 10 | Implemented; 7/7 targeted tests |
| prompt_results/agent-environmental-readiness-v2/graze-rest-parasite-load-farmer | done | 2026-12-30T07:36:55Z | 2026-12-30T07:36:55Z | 10 | Implemented; 8/8 targeted tests |
| prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer | done | 2026-12-30T07:46:29Z | 2026-12-30T07:46:29Z | 8 | Implemented; 24/24 targeted tests |
| prompt_results/agent-environmental-readiness-v2/hail-swath-farmer | done | 2026-12-30T08:03:56Z | 2026-12-30T08:03:56Z | 12 | Implemented; 6/6 targeted tests |
| prompt_results/agent-environmental-readiness-v2/hay-windrow-weather-farmer | done | 2026-12-30T08:17:23Z | 2026-12-30T08:17:23Z | 13 | Implemented; 13/13 targeted tests |
| prompt_results/agent-environmental-readiness-v2/heat-dome-extreme-farmer | done | 2026-12-30T08:25:36Z | 2026-12-30T08:25:36Z | 13 | Implemented; 11/11 targeted tests |
| prompt_results/agent-environmental-readiness-v2/heat-milk-cold-chain-farmer | done | 2026-12-30T08:31:33Z | 2026-12-30T08:31:33Z | 12 | Implemented; 11/11 targeted tests |
| prompt_results/agent-environmental-readiness-v2/heavy-rain-crusting-farmer | done | 2026-12-30T08:40:40Z | 2026-12-30T08:40:40Z | 14 | Implemented; 12/12 targeted tests |
| prompt_results/agent-environmental-readiness-v2/hive-siting-environmental-hazards-farmer | done | 2026-12-30T08:47:27Z | 2026-12-30T08:47:27Z | 12 | Implemented; 9/9 targeted tests |
| prompt_results/agent-environmental-readiness-v2/hive-water-stress-forage-dearth-farmer | done | 2026-12-30T08:55:43Z | 2026-12-30T08:55:43Z | 12 | Implemented; 6/6 targeted tests |
| prompt_results/agent-environmental-readiness-v2/honey-humidity-storage-farmer | done | 2026-12-30T09:04:03Z | 2026-12-30T09:04:03Z | 16 | Implemented; 7/7 targeted tests |
| prompt_results/agent-environmental-readiness-v2/humidity-leaf-wetness-disease-farmer | done | 2026-12-30T09:14:51Z | 2026-12-30T09:14:51Z | 10 | Implemented; 9/9 targeted tests |
| prompt_results/agent-environmental-readiness-v2/irrigation-winterisation-farmer | done | 2026-12-30T09:33:16Z | 2026-12-30T09:33:16Z | 8 | Implemented; 10/10 targeted tests |
| prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer | done | 2026-12-30T09:42:31Z | 2026-12-30T09:42:31Z | 7 | Implemented; 18/18 targeted tests |
| prompt_results/agent-environmental-readiness-v2/livestock-cold-winter-ration-farmer | done | 2026-12-30T09:56:33Z | 2026-12-30T09:56:33Z | 9 | Implemented; 4/4 targeted tests |
| prompt_results/agent-environmental-readiness-v2/livestock-heat-load-farmer | done | 2026-12-30T10:27:17Z | 2026-12-30T10:27:17Z | 11 | Implemented; 7/7 targeted tests |
| prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer | done | 2026-12-30T10:35:57Z | 2026-12-30T10:35:57Z | 12 | Implemented; 7/7 targeted tests |
| prompt_results/agent-environmental-readiness-v2/mite-seasonality-farmer | done | 2026-12-30T10:40:38Z | 2026-12-30T10:40:38Z | 9 | Implemented; 8/8 targeted tests |
| prompt_results/agent-environmental-readiness-v2/mud-trafficability-machine-wear-farmer | done | 2026-12-30T10:49:04Z | 2026-12-30T10:49:04Z | 10 | Implemented; 17/17 targeted tests |
| prompt_results/agent-environmental-readiness-v2/multi-year-climate-regime-farmer | done | 2026-12-30T11:06:46Z | 2026-12-30T11:06:46Z | 12 | Implemented; 11/11 targeted tests |
| prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer | done | 2026-12-30T11:14:26Z | 2026-12-30T11:14:26Z | 16 | Implemented; 13/13 targeted tests |
| prompt_results/agent-environmental-readiness-v2/nutrient-sufficiency-uptake-farmer | done | 2026-12-30T11:23:41Z | 2026-12-30T11:23:41Z | 14 | Implemented; 9/9 targeted tests |
| prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer | done | 2026-12-30T11:33:29Z | 2026-12-30T11:33:29Z | 10 | Implemented; 9/9 targeted tests |
| prompt_results/agent-environmental-readiness-v2/pollination-contract-timing-farmer | done | 2026-12-30T11:41:08Z | 2026-12-30T11:41:08Z | 11 | Implemented; 9/9 targeted tests |
| prompt_results/agent-environmental-readiness-v2/postharvest-don-mycotoxin-sample-grade-farmer | done | 2026-12-30T11:48:31Z | 2026-12-30T11:48:31Z | 9 | Implemented; 6/6 targeted tests |
| prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer | done | 2026-12-30T11:56:23Z | 2026-12-30T11:56:23Z | 8 | Implemented; 5/5 targeted tests |
| prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer | done | 2026-12-30T12:08:55Z | 2026-12-30T12:08:55Z | 11 | Implemented; 10/10 targeted tests |
| prompt_results/agent-environmental-readiness-v2/rainfall-regime-farmer | done | 2026-12-30T12:15:23Z | 2026-12-30T12:15:23Z | 12 | Implemented; 7/7 targeted tests |
| prompt_results/agent-environmental-readiness-v2/root-crop-frost-cellar-loss-farmer | done | 2026-12-30T12:24:09Z | 2026-12-30T12:24:09Z | 8 | Implemented; 5/5 targeted tests |
| prompt_results/agent-environmental-readiness-v2/seasonal-predation-farmer | done | 2026-12-30T12:37:18Z | 2026-12-30T12:37:18Z | 12 | Implemented; 13/13 targeted tests |
| prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer | done | 2026-12-30T12:41:16Z | 2026-12-30T12:41:16Z | 8 | Implemented; 7/7 targeted tests |
| prompt_results/agent-environmental-readiness-v2/smoke-and-bees-farmer | done | 2026-12-30T12:48:41Z | 2026-12-30T12:48:41Z | 13 | Implemented; 10/10 targeted tests |
| prompt_results/agent-environmental-readiness-v2/smoke-lightning-work-window-farmer | done | 2026-12-30T12:54:15Z | 2026-12-30T12:54:15Z | 12 | Implemented; 13/13 targeted tests |
| prompt_results/agent-environmental-readiness-v2/soil-class-ceiling-stones-farmer | done | 2026-12-30T13:03:55Z | 2026-12-30T13:03:55Z | 9 | Implemented; targeted tests pass |
| prompt_results/agent-environmental-readiness-v2/soil-erosion-runoff-farmer | done | 2026-12-30T13:12:04Z | 2026-12-30T13:12:04Z | 13 | Implemented; 6/6 targeted tests |
| prompt_results/agent-environmental-readiness-v2/soil-texture-water-physics-farmer | done | 2026-12-30T13:22:58Z | 2026-12-30T13:22:58Z | 9 | Implemented; 10/10 targeted tests |
| prompt_results/agent-environmental-readiness-v2/solar-radiation-generation-farmer | done | 2026-12-30T13:32:07Z | 2026-12-30T13:32:07Z | 14 | Implemented; 13/13 targeted tests |
| prompt_results/agent-environmental-readiness-v2/spatial-convective-rain-farmer | done | 2026-12-30T13:45:34Z | 2026-12-30T13:45:34Z | 9 | Implemented; 2/2 targeted tests |
| prompt_results/agent-environmental-readiness-v2/stock-water-freezing-farmer | done | 2026-12-30T13:57:36Z | 2026-12-30T13:57:36Z | 14 | Implemented; targeted tests pass |
| prompt_results/agent-environmental-readiness-v2/storm-outage-automation-farmer | done | 2026-12-30T14:08:09Z | 2026-12-30T14:08:09Z | 10 | Implemented; 8/8 targeted tests |
| prompt_results/agent-environmental-readiness-v2/storm-tile-blowout-farmer | done | 2026-12-30T14:19:25Z | 2026-12-30T14:19:25Z | 8 | Implemented; 7/7 targeted tests |
| prompt_results/agent-environmental-readiness-v2/summer-heat-spike-farmer | done | 2026-12-30T14:27:24Z | 2026-12-30T14:27:24Z | 16 | Implemented; 6/6 targeted tests |
| prompt_results/agent-environmental-readiness-v2/sunlight-day-length-farmer | done | 2026-12-30T14:37:34Z | 2026-12-30T14:37:34Z | 12 | Implemented; 8/8 targeted tests |
| prompt_results/agent-environmental-readiness-v2/thermal-index-early-warning-farmer | done | 2026-12-30T14:44:09Z | 2026-12-30T14:44:09Z | 8 | Implemented; 5/5 targeted tests |
| prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer | done | 2026-12-30T15:03:28Z | 2026-12-30T15:03:28Z | 10 | Implemented; 6/6 targeted tests |
| prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer | done | 2026-12-30T15:15:28Z | 2026-12-30T15:15:28Z | 9 | Implemented; 11/11 targeted tests |
| prompt_results/agent-environmental-readiness-v2/weather-damage-to-panels-farmer | done | 2026-12-30T15:28:34Z | 2026-12-30T15:28:34Z | 14 | Implemented; 6/6 targeted tests |
| prompt_results/agent-environmental-readiness-v2/weather-fly-lameness-farmer | done | 2026-12-30T15:37:51Z | 2026-12-30T15:37:51Z | 14 | Implemented; 10/10 targeted tests |
| prompt_results/agent-environmental-readiness-v2/weather-livestock-sale-logistics-farmer | done | 2026-12-30T15:43:45Z | 2026-12-30T15:43:45Z | 9 | Implemented; 7/7 targeted tests |
| prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer | done | 2026-12-30T15:51:10Z | 2026-12-30T15:51:10Z | 12 | Implemented; 8/8 targeted tests |
| prompt_results/agent-environmental-readiness-v2/wet-soil-nitrogen-loss-farmer | done | 2026-12-30T15:58:19Z | 2026-12-30T15:58:19Z | 15 | Implemented; 5/5 targeted tests |
| prompt_results/agent-environmental-readiness-v2/wet-traffic-compaction-farmer | done | 2026-12-30T16:09:15Z | 2026-12-30T16:09:15Z | 16 | Implemented; 1/1 targeted test |
| prompt_results/agent-environmental-readiness-v2/wind-drift-downwind-exposure-farmer | done | 2026-12-30T16:21:40Z | 2026-12-30T16:21:40Z | 14 | Implemented; 7/7 targeted tests |
| prompt_results/agent-environmental-readiness-v2/winter-colony-survival-farmer | done | 2026-12-30T16:31:18Z | 2026-12-30T16:31:18Z | 14 | Implemented; targeted tests pass |
| prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer | done | 2026-12-30T16:37:55Z | 2026-12-30T16:37:55Z | 9 | Implemented; 7/7 targeted tests |
| prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer | done | 2026-12-30T16:46:15Z | 2026-12-30T16:46:15Z | 9 | Implemented; 3/3 targeted tests |
