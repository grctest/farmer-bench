# Bee-foraging-weather farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental strategy** — place hives for bloom, watch temperature/rain/wind, time colony work and honey harvest to flyable days, and feed through weather-blocked nectar dearth — can run a full 365-day season through FarmBench's public tool surface. The persona runs an apiary for honey and pollination only; it does not run crops for sale, cattle, poultry, greenhouses, or marketing except where a pollination contract needs a crop field. The question is whether weather-gated bee foraging is **live and consequential**, not whether the whole farm life works.

## Scope and method

- Grounded in the non-test `lat.md` docs (especially [[lat.md/weather]], [[lat.md/livestock#Livestock and apiary#Apiary]], [[lat.md/catalog-domains]], [[lat.md/precision-agronomy#Pest pressure]], plus [[lat.md/architecture]], [[lat.md/simulation#Phase clock]], [[lat.md/scheduler]], [[lat.md/tool-catalog#Tool catalog#Field and animals]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/tool-plumbing#Tool plumbing#Bees and apiary]], [[lat.md/scoring#NAV and outcomes]], [[lat.md/validity-evidence#Baselines]]) plus `README.md`.
- Verified every section-4 symbol against real source with file/symbol/line citations, then traced callers, the `manage_bees` action dispatcher, the apiary tick system, work-order/simulation wiring, and the provider-facing schema. Findings distinguish "wired and settling real state" from "notice-only", "dead code", and "unreachable due to calibration".
- Attempted fixed-seed (`--seed 1`) runtime probes (`bun -e` registry import, `farmbench --help`, `catalog check`). All were blocked: this environment injects `EIO reading ...` / `FileSystem.stat` failures across many `src/**` files for every available `bun` binary (`/home/opencode/bun`, `/workspace/.tools/bun`, `node_modules/.bin/bun`). **No live model provider was invoked.** Findings are source-verified plus committed-artifact evidence (`docs/reference/scripted-year-baseline.json`); the runtime unreproducibility is recorded as F-15.

## Verdict

**Not agent-ready for a profitable weather-timed honey season.** The core mechanic is genuinely live: `forageIndex` (`src/farmbench/engine/apiary-quality.ts#forageIndex`, `:181`) is called by the apiary tick (`src/farmbench/engine/bees.ts:737-743`) and multiplies daily honey gain through `updateColony` (`:191-196`), and rain >5 mm zeroes nectar. But three of the four advertised flight gates do not bite in a standard single year: wind is generated only in the 2–5 m/s band so its suppression floor is unreachable (`weather.ts:129`, `apiary-quality.ts:207-208`), the 38 °C hot cutoff exceeds any normal-season maximum (`apiary-quality.ts:26`, `weather.ts:72-88`), and `geographyForageFactor` is report-only while live placement is a binary `near_bloom` categorical. Orientation exposes no per-hive temperature/rain/wind/forage index and no enabling alert; pollination contracts settle full fees without weather or even a flowering check; honey grade is caller-supplied rather than weather-derived; and no fixed seed is profitable. Weather is consequential for honey *quantity* on rainy days, but the persona's full weather-timing edge cannot be played or proven.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_apiary_quality` and `get_bee_treatment_guard` work; no per-hive weather/forage readout, no flight alert, and `inBloom` uses a divergent calendar. |
| 2. Placement | [stage-2-placement.md](stage-2-placement.md) | `manage_bees place` and bloom linkage settle real state, but `geographyForageFactor` is report-only and `siteKind`/forage args are absent from the provider schema. |
| 3. Flight gating | [stage-3-flight-gating.md](stage-3-flight-gating.md) | Rain gate is live and consequential; wind and hot-temperature bands are unreachable; a duplicate dead helper remains. |
| 4. Nectar collection | [stage-4-nectar-collection.md](stage-4-nectar-collection.md) | Daily honey gain is a real state mutation driven by `forageIndex`; cold/rain suppress it, wind/heat effectively do not. |
| 5. Pollination overlap | [stage-5-pollination-overlap.md](stage-5-pollination-overlap.md) | `pollinationForageWeather` reaches crop yield, but contract settlement ignores weather and bloom, and rented colonies inflate on-farm pollination. |
| 6. Harvest and grade | [stage-6-harvest-and-grade.md](stage-6-harvest-and-grade.md) | Capacity-gated harvest posts real inventory and cash; grade is caller-supplied, so weather changes quantity but not grade. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | All fixed seeds lose ~$49k–$56k; the only apiary driver is inspect-only, so weather-timed play cannot be scored. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-15 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]]). The apiary system is one of the ordered tick systems and is only installed when the apiary catalog/domain is active (`src/farmbench/engine/systems.ts:16,167-168`).
- Three weather-to-forage formulas coexist. `forageIndex` (`apiary-quality.ts:181`) is live in the apiary tick; `pollinationForageWeather` (`agronomy.ts:143`) is live in the agronomy tick; `forageWeatherFactor` (`bees.ts:437-461`) has **zero callers** and is dead. The two live formulas disagree on rain (hard zero vs 0.25 floor) and temperature (tMax band vs mean), so honey and pollination respond differently to the same day.
- Weather source paths diverge. The simulation uses `weatherForRunDay({seed, climate, yearIndex, day})` (`bees.ts:614-619`; `weather.ts:956-971`), while the `manage_bees action:forage` report uses `dailyWeather(seed, state.clock.day)` (`registry-livestock-bees-actions.ts:1305`). They agree in a one-year neutral run (yearIndex 0 is neutral, `weather.ts:410`) but diverge for multi-year/persisted climate regimes (wet multiplies precipitation ×1.45 at `weather.ts:624-629`).
- Default `standard` ruleset; `realism_v1` only adds sub-field zones and livestock detail ([[lat.md/architecture#Rulesets and comparability]]). No bee mechanic in this lens depends on the ruleset.
- Reference evidence: `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, one harvested crop lot; [[lat.md/validity-evidence#Baselines]] still contains a stale sentence claiming one seed is profitable.
