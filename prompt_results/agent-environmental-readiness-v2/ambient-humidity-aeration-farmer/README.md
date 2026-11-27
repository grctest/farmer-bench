# Audit: ambient-humidity aeration farmer (v2)

**Verdict: Ready end-to-end.** Seeded daily humidity is real, the aeration tool derives equilibrium air from that weather (and ignores forged air arguments), moving moisture and charging fan cost; dryer fuel and heat damage settle into lot value and grade; sale paths price the result.

**Lens:** weather-driven aeration moisture; the edge is moving grain toward equilibrium with ambient air, burning dryer fuel only when needed and avoiding heat-damage dockage. Scope excludes livestock and energy except where a drying decision changes them.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads plus a Node 26 `--experimental-strip-types` runtime probe of pure helpers (no file writes, no live provider). **`S` = source-verified, `R` = runtime-probed.** `bun` is unavailable, so no full 365-day CLI run; profit evidence is the committed reference artifact.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Weather humidity](stage-2-weather-humidity.md)
3. [Equilibrium](stage-3-equilibrium.md)
4. [Drying](stage-4-drying.md)
5. [Heat damage](stage-5-heat-damage.md)
6. [Settlement](stage-6-settlement.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/crops.md` — yield, harvest moisture and drying.
- `lat.md/weather.md#Daily weather` — seeded temperature/humidity.
- `lat.md/season-workflows.md` — harvest and post-harvest aeration.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md` — storage/drying tool groups.

## Key source symbols

`weather.ts#relativeHumidityForDay` (`:413`), `#dailyWeather` (`:389`); `drying.ts#aerationEquilibriumMoisturePct` (`:642`), `#aeratedMoisturePct` (`:660`), `#aerateGrainLot` (`:1228`), `#estimateDrying` (`:132`), `#dryerBatchFuelGallons` (`:538`), `#heatDamageShare` (`:1053`), `#dryGrainLot` (`:436`); `storage-logistics.ts#storageAirForDay` (`:213`); `tools/registry/storage.ts#aerateStorage` (`:977`), dry-batch dispatch (`:790-935`); `tools/registry/observability.ts:220-236`.

## Bottom line

**Works:** all seven stages are exposed and consequential; the public aeration tool is weather-driven and rejects caller-supplied humidity; fan cost, dryer fuel and heat dockage all post to the ledger and change delivered value.

**Gaps:** the engine `aerateGrainLot` still accepts caller air arguments (only the tool overrides them); aeration is a single 24 h-capped call, so multi-night strategies need repeated calls; no full-season fixed-seed counterfactual for this lens.
