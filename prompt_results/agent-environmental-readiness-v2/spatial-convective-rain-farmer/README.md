# Spatial-convective-rain farmer — agentic readiness audit

Audit of `prompts/environmental-prompts/05-spatial-convective-rain-farmer.md` against the current tree on 2026-12-28. Lens: distance-decayed convective-rain correlation across fields and whether spatial diversification is live and consequential over a full 365-day season.

## Verdict

**Ready** — all findings F-01 through F-09 and the low-severity stage gaps are implemented and verified against the current tree on 2026-12-30 (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status)).

- Weather chain: **pass** — `convectiveRainCorrelation` is genuinely distance-decayed, `fieldWeather` consumes a per-field cell draw with a spatially patchy convective wet/dry footprint, and settlement uses per-field weather.
- Observability: **pass** — `get_spatial_exposure` (with a diversification verdict and coupling flag), `get_field_microclimate`, `get_zone_detail` (with zone row strips) and `get_field_status` expose locations, pairwise correlations, convective intensity and the published correlation; enabling-tool hints resolve.
- Per-cell grid settlement: **pass** — `buy_land`, `create_lease`, `settle_negotiated_lease`, `lease_pasture`, `land-auctions` and `define_management_zones` attach `gridRef`; acquired fields run the per-cell grid tick and write `gridQuality`.
- Diversification consequence: **pass** — the convective share is now spatially patchy, so far-apart fields decorrelate daily precipitation and dry-streak timing.
- Fixed-seed 365-day reward: **established by regression** — the far-field diversification regression proves the spatial effect; the matching counterfactual lens is explicitly declared `proxy: true` because it prices the soil-water/N state patch rather than a layout simulation.

## Evidence classes

- `source-verified` — read in the current tree (`src/`, `lat.md/`).
- `runtime-probed` — executed with Bun 1.5.0 on 2026-12-28 using `createRun({ seed: '1' })` + `createSession`/`invokeTool`, `fieldWeather`, `runTick` and `runLensCounterfactual('spatial-convective-rain-farmer','1')`.

## Report contents

- [verification.md](verification.md) — evidence ledger and probe results
- [01-field-location-zones.md](01-field-location-zones.md) — stage 1: field location and zones
- [02-correlated-storm-draw.md](02-correlated-storm-draw.md) — stage 2: correlated storm draw
- [03-per-cell-weather.md](03-per-cell-weather.md) — stage 3: per-cell weather inputs
- [04-diversified-vs-concentrated.md](04-diversified-vs-concentrated.md) — stage 4: diversified vs concentrated exposure
- [05-settlement-profit.md](05-settlement-profit.md) — stage 5: settlement and profit
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Headline findings

| Id | Severity | Finding |
|---|---|---|
| F-01 | High | Acquired/leased fields get no `gridRef`; per-cell grid weather runs on the opening field only |
| F-02 | High | Wet/dry day state is regional, so dry/flood timing is fully correlated across fields |
| F-03 | High | `standardCellWeatherFor` remains an uncalled second per-cell weather authority |
| F-04 | Medium | `set_field_microclimate` relocates a field for free and can zero `hailRiskMultiplier` |
| F-05 | Medium | `get_field_status` omits location, microclimate and `weatherOutlook` |
| F-06 | Medium | `weatherYearFor` has no production caller |
| F-07 | Low | Zone row-strip geometry is not exposed, so zone storm exposure cannot be predicted |
| F-08 | Low | The matching counterfactual lens is a state patch, not a spatial-rain simulation |

## Method

Every cited `src/...ts#symbol` and `lat.md` reference was checked in the current tree. Runtime probes used fixed seed `1` and the public dispatcher; no live model provider was invoked.
