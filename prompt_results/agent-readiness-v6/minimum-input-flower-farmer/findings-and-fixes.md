# Findings and fixes - minimum-input flower farmer

Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. All findings are source-verified; none are runtime-probed. Counts: Critical 1, High 1, Medium 2, Low 1.

## F93-01 - Critical: no cooler-free harvest or holding path

- Evidence: `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` calls `flowerCoolingGate` and, without a serviceable cooler, re-queues the harvest order with `COOLING_REQUIRED` and leaves the stand intact. `src/farmbench/tools/registry/storage.ts#holdFlowers` applies the same gate, and `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` is 400,000 cents for 2,400 bunches.
- Impact: the persona's defining choice - accept lower grade for a lean or absent cooler - cannot complete a single whole-field cut. The cheapest supported flower path requires the most capital-intensive holding asset.
- Fix: in `src/farmbench/engine/infrastructure-assets.ts` add a lean holding tier (shade shed / smallest cooler) and let `flowerCoolingGate` return an `ok: 'no_cooler'` variant; in `applyFlowerHarvestCompletion` and `holdFlowers`, stamp `storageQuality.holdingMode = 'no_cooler'` instead of queueing, and in `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` apply the existing 24 C/55% RH penalties. Keep the premium cooler as an upgrade.
- Regression scenarios - positive: harvest with no cooler mints a bunch lot graded no worse than `florist_c`, decays at no-cooler rates, and sells through `florist_direct`/`flower_cull`. Negative: with a failed cooler the harvest still refuses rather than minting a premium-grade lot; with a full cooler the order queues `COOLER_FULL`.

## F93-02 - High: zoned harvest bypasses the flower cooler gate

- Evidence: `src/farmbench/engine/crop-zones.ts#harvestZone` mints flower lots (`L-<field>-<zone>-<crop>-Y<year>-cutN`, unit `FLOWER_SALE_UNIT` at line 1413) and books zoned cut labour, but the file imports no `flowerCoolingGate` and stamps no cooler holding record. By contrast the whole-field path gates on it. `src/farmbench/engine/infrastructure-assets.ts#flowerLotHoldingFailed` treats an unstamped lot as unheld, not failed.
- Impact: two public harvest surfaces disagree on a mandatory prerequisite; a player can avoid the cooler entirely by harvesting zone-by-zone, which also undercuts the F93-01 min/max question. Zones are enabled by default (`src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS`).
- Fix: call `flowerCoolingGate` in the flower branch of `harvestZone` and stamp the same `storageQuality` holding fields (or refuse) as the whole-field path.
- Regression scenarios - positive: zone flower harvest with a cooler stamps the cooler and holds; without one it queues `COOLING_REQUIRED`. Negative: a grain zone harvest is unaffected; a second harvest of the same zone/cut is rejected by the cut counter.

## F93-03 - Medium: cut-labour refusal reason is discarded

- Evidence: `src/farmbench/engine/labor.ts#postFlowerCutLabour` returns `{reason}` for missing `cut_gloves` PPE, shift-cap overflow or no employed worker; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` ignores it and settles the cut with the fallback `HAND_HARVEST_LABOUR` charge. The owner/fallback path therefore bypasses the PPE and shift-cap gates that the worker path enforces.
- Impact: the labor model is not uniformly enforced; a cut can proceed with unmet safety preconditions while the observation gives no explanation.
- Fix: propagate the reason into the harvest result (rejected or warning plus `enablingTool: buy_ppe`) and require PPE on the fallback path too.
- Regression scenarios - positive: no PPE -> cut refused with `buy_ppe`. Negative: PPE stocked and within the shift cap -> cut posts once; a worker path still dedupes by cut key.

## F93-04 - Medium: no flower-specific no-input lever or grade rule

- Evidence: `src/farmbench/engine/agronomy.ts#fieldPestQuality` and `src/farmbench/engine/phenology.ts#dailyQualityProduct` are generic; `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` has no flower line; there is no low-input preset or flower cost-lever entry (the catalog prices are `estimate`/`low`).
- Impact: the min/max strategy is expressed only through generic mechanics; the agent cannot tell a deliberate low-input flower plan from generic neglect, and the grade response is not flower-calibrated.
- Fix: add a flower entry to `POSTHARVEST_LINES` (bunch-based packing/grading) and publish a flower no-input advisory through `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.
- Regression scenarios - positive: a flower line accepts bunch lots and upgrades grade within capacity. Negative: a kg-based line still refuses/does not convert a bunch lot.

## F93-05 - Low: holding mode is inferred, never persisted

- Evidence: `src/farmbench/tools/registry/storage.ts#holdFlowers` writes setpoints and structure id only; `src/farmbench/engine/crop-quality.ts` derives `holdingMode` from the linked structure's condition each Night.
- Impact: behavior is correct today (a failed cooler decays at no-cooler rates, resolving the MI-05 concern at the Night caller), but the lot record cannot distinguish "held" from "held in a failed cooler" without a structure lookup.
- Fix: persist `holdingMode` alongside `holdingTempC`/`holdingRhPct` in `holdFlowers` and re-derive it in the Night pass.
- Regression scenarios - positive: a lot in a failed cooler carries `no_cooler` and decays accordingly. Negative: a lot in a healthy cooler keeps `cooler` and its premium grade.
