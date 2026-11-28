# Stage 5 — Honey flow (bloom calendar)

## Intent

`lat.md/livestock.md` intends `apiaryBloomActive` and the bloom bonus to translate into measurable daily honey gain.

## Verified implementation

- `apiaryBloomActive` (`bees.ts:562-571`) checks the day against `APIARY_BLOOM_CALENDAR` (loaded at `calibrated-livestock.ts:264`). `source-verified`.
- `bees.ts:1078-1081` combines `bonus.nectarMultiplier` with `(apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR)`; `:1103-1113` feeds `daily_nectar_flow_kg × bloomMultiplier` into `updateColony`. `source-verified`.
- `APIARY_BLOOM_CALENDAR` is also published in observation (`observe-views.ts:2355`). `source-verified`.

## Verdict

**Works.** Bloom state is genuinely consulted in the daily honey-gain mutation; it is not a dead helper.
