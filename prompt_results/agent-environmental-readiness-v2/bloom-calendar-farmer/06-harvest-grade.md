# Harvest and grade

## Scope

`manage_bees harvest`, `honeyGrade`, `harvestCapacity`; does bloom-driven flow change extractable honey, grade, and settlement?

## What works

- `manage_bees action=harvest` is evening-only, once per apiary day, refuses withdrawal windows (`LABEL_VIOLATION`), respects `harvestCapacity` (extraction/storage gates, defaults 200/500 kg), charges extraction labour, clears honey proportionally, stamps `honeyGrade`/moisture/purity, writes a `HONEY-*` ledger-bearing lot into inventory, and ignores caller-supplied grade labels. `evidence: source-verified, runtime-probed` (P5: 20 kg hive → 44 lb lot, grade A, 22,000 cents, second same-day harvest refused `CAPACITY_EXCEEDED`).
- Bloom changes extractable honey through the quantity path (P6: 16.67 kg peak on bloom vs 2.92 kg on a vegetative stand) and through colony health (`honeyGradeFromHiveState` subtracts a health penalty under 70%, so a starved non-bloom hive grades lower). `evidence: runtime-probed` (P6).
- `honeyGrade` thresholds are live: purity ≥ 90, moisture ≤ 18.6 → A; ≥ 80 → B; smoke taint ≥ 25% → processing; multipliers 1 / 0.9 / 0.72 / 0.4 (`src/farmbench/engine/apiary-quality.ts#honeyGrade`). `evidence: source-verified`.
- `harvestCapacity` is published from `apiary-harvest-capacity.ts` and responds to booked extraction/storage (`manage_bees action=storage` / `extraction`). `evidence: source-verified`.
- Bloom-derived floral purity is computed each tick in `src/farmbench/engine/bees-winter-storage.ts` (92 blooming / 88 bloomActive / 80 otherwise) and feeds the persisted `storedGrade` readout. `evidence: source-verified, runtime-probed` (P7: `storedGrade` C on a bloom-free stand).

## What is broken or missing

1. **[Medium] Bloom-derived floral purity never survives to state or to the harvest lot.** `settleApiaryWinterAndStorage` returns `honeyFloralPurityPct` and `honeyMoisturePct`, but the apiary tick's returned entry (`src/farmbench/engine/bees.ts`, `createApiarySystem` return object) destructures only `stored` and the storage climate, dropping both fields. Harvest then re-derives purity from `entry.honeyFloralPurityPct ?? 92` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`, `gradeForEntry`), so a dearth-year hive that the store graded C/B harvests as grade A. `evidence: runtime-probed` (P8: tick `storedGrade: C`, harvest grade `A`; P7: entry `honeyFloralPurityPct` undefined after tick).
2. **[Low] Grade disagreement between readout and settlement.** Because of (1), `get_apiary_quality.storedGrade` / `honeyGrade` can read B/C while the harvest lot settles at A (when storage is clean). An agent cannot predict its payoff. `evidence: runtime-probed` (P7, P8).
3. **[Low] Winter consumes the whole honey pool if the agent waits.** `bees-winter-storage.ts` deducts the calibrated winter ration (60 lb/hive) from `colony.honeyKg` outside the nectar season, so a hive that ends the season with 16.7 kg never carries it into year 2; the agent must harvest before day 240. There is no explicit "harvest before winter" alert. `evidence: runtime-probed` (P6: `yearEndHoney: 0` in every run) and `doc-verified (livestock.md#Winter ration and honey storage)`.
4. **[Low] `honeyMoisturePct` is also dropped from the tick**, so the storage moisture the game computed (ambient-humidity based) never reaches the hive record; harvest uses the 17.5% default. `evidence: source-verified`.

## Status

- Evidence classes: `doc-verified (livestock.md)`, `source-verified`, `runtime-probed`.
- Outcome: **Harvest and settlement work; the bloom purity chain does not reach the lot**; fix F1.
