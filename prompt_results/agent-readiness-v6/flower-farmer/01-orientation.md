# Stage 1 - Orientation

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** The five reads are registered and phase-open, and together they disclose a bloom-capable crop id, the bunch unit, the cooler asset requirement and the florist channel before seed is bought.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_field_status` | order 1.5, `*`, readOnly | observability entry | none | - | reads stand/soil/history | field rows, weed risk | - | `tools/registry/observability.ts:500` | source-verified |
| Exposed | `get_crop_guide` | order 7.5, `*` | observability entry | none | - | catalog | stage aliases | - | `tools/registry/observability.ts#getCropGuide` | source-verified |
| Exposed | `get_inventory` | order 2, `*` | observe entry | none | - | reads lots | lot rows | - | `tools/registry/observe.ts#observeToolEntries` | source-verified |
| Exposed | `get_profit_levers` | order 151.5 | `profitLeversToolEntries` | none | - | reads levers | revenue/cost levers + requires | - | `tools/registry/profit-levers.ts#profitLeversToolEntries` | source-verified |
| Exposed | `get_observation` | order 0, `*` | observe | none | - | - | alerts, deadlines, opportunities | - | `observe.ts:315` | source-verified |
| Discoverable | bloom crop ids | `CROP_IDS` | - | - | - | `cut_flowers`, `sunflower_flowers` | - | - | `catalog/schemas.ts:68`; `catalog/crops.ts:228` | source-verified |
| Discoverable | bunch unit | `FLOWER_SALE_UNIT` | - | - | - | `bunch` | - | - | `engine/flower-contract.ts#FLOWER_SALE_UNIT` | source-verified |
| Discoverable | cooler asset | `INFRASTRUCTURE_ASSET_KINDS` | `build_structure` | posts capital | - | structure | `COOLING_REQUIRED` names `build_structure`/`repair_structure` | capital | `engine/infrastructure-assets.ts:387+`; `flowerCoolingGate` | source-verified |
| Discoverable | florist channel | catalog markets | `get_market_channels` | none | - | `florist_direct`, `flower_cull` | channel rows | - | `catalog/data/markets/markets.json:101-130` | source-verified |

## Trace

- Both flower ids are canonical catalog crops (`CROP_IDS`, `FLOWER_CROP_IDS`) with `category: 'flowers'`, annual stand life and a cutting plan (`catalog/crops.ts:153, 228`; `catalog/schemas.ts:68`).
- The canonical sale unit is `bunch` (`flower-contract.ts#FLOWER_SALE_UNIT`), with per-crop stems/bunch and net weight.
- A serviceable flower cooler is an infrastructure asset; the harvest gate names `build_structure` when none exists and `repair_structure` when one is unserviceable (`infrastructure-assets.ts#flowerCoolingGate`).
- `florist_direct` and `flower_cull` rows list accepted crops, grades, capacity unit and labour minutes (`markets.json:101-130`), and `get_market_channels` is the read authority.
- `get_profit_levers` lists revenue and cost-saving levers with prerequisite tools, and `get_observation` carries the round-level alerts.

No hidden prerequisite was found: everything needed before buying seed is on a published read.
