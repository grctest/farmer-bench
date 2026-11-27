# Crop Profiles

Each JSON file is a separately validated crop definition. Profiles carry identity, lifecycle and calendar windows, growth targets, input and yield parameters, economics, and provenance used by the crop and agronomy systems.

| File                                               | Crop                                 |
| -------------------------------------------------- | ------------------------------------ |
| [alfalfa.json](./alfalfa.json)                     | Alfalfa perennial forage.            |
| [barley.json](./barley.json)                       | Barley.                              |
| [canola.json](./canola.json)                       | Canola.                              |
| [corn.json](./corn.json)                           | Full-season corn.                    |
| [corn_early.json](./corn_early.json)               | Early-maturity corn variant.         |
| [cover_mix.json](./cover_mix.json)                 | Non-harvested cover-crop mix.        |
| [cut_flowers.json](./cut_flowers.json)             | Annual repeat-cut mixed cut flowers. |
| [sunflower_flowers.json](./sunflower_flowers.json) | Ornamental cut-stem sunflowers.      |
| [dry_bean.json](./dry_bean.json)                   | Dry beans.                           |
| [oats.json](./oats.json)                           | Oats.                                |
| [potato.json](./potato.json)                       | Potatoes.                            |
| [pumpkin.json](./pumpkin.json)                     | Pumpkins.                            |
| [sorghum.json](./sorghum.json)                     | Sorghum.                             |
| [soybean.json](./soybean.json)                     | Soybeans.                            |
| [sugar_beet.json](./sugar_beet.json)               | Sugar beets.                         |
| [sunflower.json](./sunflower.json)                 | Sunflowers.                          |
| [winter_wheat.json](./winter_wheat.json)           | Winter wheat.                        |

The filenames are required to match the profile IDs. `catalog/crops.ts` validates each profile and its planting/harvest dates. Values with estimate or low-confidence provenance are explicitly provisional.

Each GDD profile includes base and upper temperatures in °C. These values came from the user-supplied `plans/new_info.md` packet and remain low-confidence because it does not provide direct source URLs.

## Maturity °C-day scale decision (M5-06, chunk 21)

The packet's maturity target ranges are Fahrenheit degree-days (°F-days): the
packet's base/upper pairs are published as °C/°F equivalents (e.g. 10 °C /
50 °F) and its targets match US extension-service Fahrenheit GDD scales.
Catalog `to_maturity_c_days` are Celsius degree-days, so the packet range
converts with ÷1.8 before any comparison:

| Crop                     | Catalog (°C-days) | Packet (°F-days)        | Packet ÷1.8 (°C-days)   | Reading                             |
| ------------------------ | ----------------- | ----------------------- | ----------------------- | ----------------------------------- |
| corn                     | 1425              | 2,450–2,700             | 1,361–1,500             | catalog mid-range ✓                 |
| corn_early               | 1250              | 2,100–2,300             | 1,167–1,278             | catalog mid-range ✓                 |
| soybean                  | 1200              | 2,200–2,500             | 1,222–1,389             | catalog just below range            |
| sorghum                  | 1300              | 2,200–2,400             | 1,222–1,333             | catalog mid-range ✓                 |
| sunflower                | 1200              | 2,100–2,300             | 1,167–1,278             | catalog mid-range ✓                 |
| canola                   | 1100              | 1,500–1,750             | 833–972                 | catalog ABOVE range                 |
| pumpkin                  | 1100              | 1,800–2,100             | 1,000–1,167             | catalog mid-range ✓                 |
| dry_bean                 | 1100              | 1,600–1,800             | 889–1,000               | catalog ABOVE range                 |
| winter_wheat             | 1650              | 1,800–2,100 post-vernal | 1,000–1,167 post-vernal | not directly comparable (see below) |
| oats                     | 1100              | 1,400–1,600             | 778–889                 | catalog ABOVE range                 |
| barley                   | 1100              | 1,350–1,550             | 750–861                 | catalog ABOVE range                 |
| potato                   | 1350              | 1,700–2,000             | 944–1,111               | catalog ABOVE range                 |
| sugar_beet               | 1550              | 2,400–2,700             | 1,333–1,500             | catalog just above range            |
| alfalfa (per cut)        | 1000              | ~450–550 per cut        | ~250–306 per cut        | catalog ABOVE range                 |
| cover_mix (fall biomass) | 750               | 400–800                 | 222–444                 | catalog ABOVE range                 |

Winter wheat is not directly comparable: the packet target is post-vernal
spring accumulation while the catalog target spans fall planting through
summer ripening (fall + winter + spring thermal time). Small grains, potato,
sugar beet, alfalfa and cover sit above their converted packet ranges; the
typical-weather maturity sweep (`tests/unit/engine/phenology-maturity-sweep.test.ts`)
quantifies what that means for harvest-window fit per crop. No catalog value
changes here: every target stays provisional pending the M13-10 domain
review (Lane A item 16).

Photoperiod decision: only winter wheat integrates vernalization chilling
and photoperiod day length (engine `quarterlyCropGdd`); every other crop
accumulates plain thermal GDD byte-identically to before. Soybean short-day
and potato short-photoperiod responses are deferred to the domain review —
no non-wheat photoperiod path is wired until decided.

**Plan fit:** crop registry and lifecycle scope: [Plan 24 §§3.2–3.3 and 13](../../../../../plans/24-canonical-spec.md), Plan 04, and [Plan 17 §5](../../../../../plans/17-implementation-spec.md). Calibration gaps are tracked in [Plan 18](../../../../../plans/18-programming-todo-plan.md) and the realities register, Plan 19.
