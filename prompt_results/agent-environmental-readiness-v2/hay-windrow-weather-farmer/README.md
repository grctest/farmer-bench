# Audit: hay-windrow-weather farmer (v2)

**Verdict: Ready end-to-end for the exposed forage seam.** Cut moisture is derived from seeded weather, Night curing/spoilage/combustion run on real ticks, the bale gate refuses wet hay and respects capacity while minting one provenance `hay` lot, and a fixed-seed year shows real feed/cash/loss deltas. Forged moisture labels cannot enter.

**Lens:** rain, humidity and heat during cutting and curing; windrow drying, bale moisture, storage spoilage and wet-bale combustion. Scope excludes home life/succession and unrelated tech trees; no constants were changed.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads plus a Node 26 `--experimental-strip-types` runtime probe of constants/helpers (no file writes, no live provider). **`S` = source-verified, `R` = runtime-probed.** No full 365-day CLI run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Cut window](stage-2-cut-window.md)
3. [Night cure](stage-3-night-cure.md)
4. [Baling gate](stage-4-baling-gate.md)
5. [Outcome](stage-5-outcome.md)

## Key design docs

- `lat.md/crops.md#Forage enterprise` — cutting, baling and storage choices.
- `lat.md/weather.md#Daily weather` / `#Forecasts` — seeded rain/humidity/heat and the pre-cut forecast.
- `lat.md/crops.md#Yield and harvest` — field loss and quality reaching the lot.
- `lat.md/environmental-systems.md#Environmental readiness integration` — how quality reaches scoring.

## Key source symbols

`engine/forage.ts#FORAGE_CROPS` (`:51`), `#FORAGE_STORAGE` (`:101`), `#FORAGE_STORAGE_CAPACITY_KG` (`:115`), `#advanceCuring` (`:396`), `#advanceForageNight` (`:427`), `#baleForage` (`:651`), `#applyForageWorkOrderCompletion` (`:948`), `#forageAlerts` (`:1145`), `#FORAGE_COMBUSTION_MAX_LOSS_SHARE` (`:125`); `tools/registry-work-order-forage.ts#forageToolEntries` (`:31`); `engine/labor-system.ts:693` Night caller; `engine/weather.ts#dailyWeather`.

## Bottom line

**Works:** all five stages exposed, reachable and consequential; weather-derived moisture, state-derived quality and bounded combustion loss; capacity refusal leaves the windrow intact.

**Gaps:** the tool exposes only `alfalfa` and `cover_mix` although the engine accepts clover/vetch/cereal_rye stands; no dedicated forage counterfactual lens; outcome evidence is structural plus reference-year data rather than a published forage-policy NAV delta.
