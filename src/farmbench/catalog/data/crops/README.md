# Crop Profiles

Each JSON file is a separately validated crop definition. Profiles carry identity, lifecycle and calendar windows, growth targets, input and yield parameters, economics, and provenance used by the crop and agronomy systems.

| File                                     | Crop                          |
| ---------------------------------------- | ----------------------------- |
| [alfalfa.json](./alfalfa.json)           | Alfalfa perennial forage.     |
| [barley.json](./barley.json)             | Barley.                       |
| [canola.json](./canola.json)             | Canola.                       |
| [corn.json](./corn.json)                 | Full-season corn.             |
| [corn_early.json](./corn_early.json)     | Early-maturity corn variant.  |
| [cover_mix.json](./cover_mix.json)       | Non-harvested cover-crop mix. |
| [dry_bean.json](./dry_bean.json)         | Dry beans.                    |
| [oats.json](./oats.json)                 | Oats.                         |
| [potato.json](./potato.json)             | Potatoes.                     |
| [pumpkin.json](./pumpkin.json)           | Pumpkins.                     |
| [sorghum.json](./sorghum.json)           | Sorghum.                      |
| [soybean.json](./soybean.json)           | Soybeans.                     |
| [sugar_beet.json](./sugar_beet.json)     | Sugar beets.                  |
| [sunflower.json](./sunflower.json)       | Sunflowers.                   |
| [winter_wheat.json](./winter_wheat.json) | Winter wheat.                 |

The filenames are required to match the profile IDs. `catalog/crops.ts` validates each profile and its planting/harvest dates. Values with estimate or low-confidence provenance are explicitly provisional.

Each GDD profile includes base and upper temperatures in °C. These values came from the user-supplied `plans/new_info.md` packet and remain low-confidence because it does not provide direct source URLs. The packet's maturity target ranges are not copied: their degree-day scale is unspecified relative to the catalog's `to_maturity_c_days`.

**Plan fit:** crop registry and lifecycle scope: [Plan 24 §§3.2–3.3 and 13](../../../../../plans/24-canonical-spec.md), Plan 04, and [Plan 17 §5](../../../../../plans/17-implementation-spec.md). Calibration gaps are tracked in [Plan 18](../../../../../plans/18-programming-todo-plan.md) and the realities register, Plan 19.
