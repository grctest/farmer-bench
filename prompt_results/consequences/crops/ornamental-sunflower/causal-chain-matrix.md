# Causal-chain matrix — ornamental sunflower

Identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 year-boundary), `realism_v1` for zone/weather/pollination seams, runtime **not re-probed**. `sunflower_flowers`: 720 °C·d per cut at 6.7/38 C, plant May 1–Jun 15 (days 121–166), three cut windows Jul/Aug/Sep 5–25, 5,400 bunch/ac, 900¢/bunch, 18,000 seeds/ac, 0.86 stand, N ref 95, `fs25_boosted`, grades `florist_a/b/c/cull`, 8 stems/bunch.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline: plant on time, hive, water/N, cut in-window, cool, settle | None | Healthy stand; cut counter | Three graded cuts | Rotation memory | Cut cycle persists | Normal inputs | Budget + field status | Highest grade sold in cap | One settlement per crop/year/day | source-verified |
| Neglected: skip hive, water and N through bloom | Omitted care | Stress, lower pollination | Lower grade/yield | Hive/rotation | Quality product carries | Paid hive/irrigation/N, partial | Limiter + `pollinationPct` | Lower revenue | Single posting | source-verified |
| Delayed: cut before bloom or after day 25 | Mistimed cut | `flowerHarvestReady` false | No lot for that cut | None | Cut counter unchanged | Next window only | Window status | No mint | No posting | source-verified |
| Severe/repeated: hold warm/dry past vase life | No cooler | Nightly decay | Grade to `cull` | Cooler contention | Lot quality persists | Re-cool/build, paid | 24 °C/55% baseline | Refused; cull disposal | Disposal once | source-verified |
| Cross-entity: rotate after sunflower/dry bean | Predecessor sclerotinia | Pressure | Grade loss via `sclerotiniaTimingGrade` | Host group | Pressure persists | Paid spray, partial | Disease readout | Lower grade | Single post | source-verified |
| Year-boundary: carry cut counter, cull lots, demand history | None | State retained | Rollover replay cannot double-settle | `flowerDemandRolloverSnapshot` | No silent reset | Next-season work | Post-rollover status | Aged lots lower | `assertFlowerCutRolloverReplay` | source-verified |
| Attempted recovery: hive, re-cool, sort | Paid actions | Better pollination/holding | Bounded gain, residual decay | Same lots | Residual history | Hive + energy | Budget/status | Improved but discounted | Posted once | source-verified |
| Attempted bypass: convert to oilseed bushels, relabel cull, repeat settlement | Wrong unit / caller label | Truth unchanged | None | Every outlet | Persisted grade | Disposal | Refusal | Refused; bunch-only | No double post | source-verified |
