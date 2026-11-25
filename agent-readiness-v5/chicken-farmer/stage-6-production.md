# Stage 6 — Production

## Intent

`lat.md/livestock.md#Poultry-lifecycle-and-hatchery` and `lat.md/livestock-systems.md#Nutrition-and-growth` describe pullet-to-lay timing, photoperiod/molt effects, shell quality, egg-unit accrual, and calibrated broiler growth.

## Surface trace

- Lifecycle constants and transitions are in `src/farmbench/engine/poultry.ts:20-34,389-470`.
- Daily layer output is derived by `layerProductionFactor` (`poultry.ts:403-414`) and applied in `src/farmbench/engine/livestock-tick-helpers.ts:464-543`.
- Broiler growth uses calibrated FCR 1.8 and a 3.5 kg market cap in `src/farmbench/engine/livestock-tick.ts:384-404,914-919`.
- Night phase transitions run through `src/farmbench/engine/labor-system.ts#runNightDomainPasses`.

## What works — runtime-probed

- Incubation resolved after 21 days on the isolated `hatchery` stream.
- A placed layer batch produced zero eggs while rearing and began accruing after 126 days.
- Registered mature layers produced immediately after the W4 CF-18 fix.
- Photoperiod and shell quality feed the lay multiplier; molt suppresses output and recovers after 45 days.
- Broiler FCR is live: a well-fed grow-out reached the 3.5 kg cap in the seed-1 probe.
- Existing poultry, W4, and calibrated-livestock tests pass.

## Broken or misleading

### CF-28 — first-batch-only output and unsynchronized head counts

`layerProductionFactor` selects only the first laying batch (`poultry.ts:407-413`). The daily tick caps that count by herd head but never sums later batches (`livestock-tick-helpers.ts:531-539`). Purchase, mortality, cull, and processing do not reconcile batch `birdCount`.

**Runtime-probed.** With a 60-head seeded laying batch plus an 83-head placed laying batch, output remained consistent with only the 60-head batch. The second cohort's production was lost.

### CF-32 — chicks inherit the wrong biological clock and weight

`placeChicks` does not set `daysSinceBirth` or `avgWeightKg` (`poultry.ts:298-312`). A broiler seed bird grows during incubation; placed chicks then inherit the aggregate weight.

**Runtime-probed.** The seed bird reached 1.87 kg before 473 chicks were placed. The new 474-head herd started grow-out at 1.87 kg rather than birth weight. Because `daysSinceBirth` remains absent, the live broiler phase-mismatch check (`src/farmbench/engine/livestock-husbandry.ts:218-229`) never runs for hatchery chicks.

### CF-37 — ration completeness is caller-attested, not inventory-backed

`feedLivestock` accepts a `components` list, checks only that names exist in the catalog, and persists the list on `feedLot` (`registry-livestock.ts:340-375`). It does not require or consume the named component lots.

**Runtime-probed.** Feeding 5 kg of `broiler-starter` while declaring all three phase SKUs returned `rationComplete:true`, with zero grower and finisher lots in inventory.

### CF-22 — species chore can bypass all production gates

`collect_eggs` adds product units directly (`species-husbandry.ts:196-207`), including on broilers and during molt. This makes the lifecycle phase model optional for an agent that knows the chore.

## Exact fixes

1. Sum laying batches and reconcile head changes in one poultry-specific helper used by purchase, mortality, cull, and processing.
2. Track age and weight per batch, or split placed chicks into a new herd. Initialize at hatch/placement and use the batch clock for phase/growth.
3. Derive ration components and completeness from actual consumed lots and quantities; require stocked phase SKUs.
4. Remove production minting from species chores as specified in CF-22.

## Verdict

**Exposed: yes. Reachable: yes. Functional: partial.** The core timing constants and calibrated FCR are live, but multi-cohort output and chick biology are not correct enough for a trustworthy poultry strategy.
