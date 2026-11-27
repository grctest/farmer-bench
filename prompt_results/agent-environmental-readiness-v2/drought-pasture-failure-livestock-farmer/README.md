# Audit index — drought-pasture-failure livestock farmer

Source-first audit of declared drought / pasture failure survival mechanics (persona: fixed-seed, 365-day agent). **No runtime probe was run**; all claims are source-verified from `src/` against non-test `lat.md/` docs.

**Overall verdict: PARTIALLY READY.** Drought events, a 1.5× water-demand multiplier, a 0.1 pasture-growth factor, reserve-driven mortality and a fully settled disaster-aid path are all live. The central defect is an authority split: the tick reads the **event flag**, observation reads the **climate regime**, and forage/bees read **either** — so the agent can be told "no drought" while the herd is dying.

## Stage documents

1. [Orientation](stage-1-orientation.md) — drought status, cover days, water demand visibility.
2. [Drought declaration](stage-2-drought-declaration.md) — `createLivestockSystem`, `isEventActive`.
3. [Water demand](stage-3-water-demand.md) — 1.5× multiplier and reserve consumption.
4. [Pasture failure](stage-4-pasture-failure.md) — growing season, `paddockGrowthKgHa`.
5. [Feed reserves / mortality](stage-5-feed-reserves.md) — cover days and drought mortality.
6. [Forage disaster aid](stage-6-forage-disaster-aid.md) — `FORAGE_DISASTER_EVENTS`, `evaluateDisasterAid`.
7. [Profit](stage-7-profit.md) — fixed-seed consequence (source-derived).

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 drought authority split (HIGH), F2 water-shortfall notice ignores multiplier (MEDIUM), F3 aid prerequisites require acreage + insurance (MEDIUM, but documented).

## Design intent sources

`lat.md/events-markets.md#Events`, `lat.md/land-water.md#Water operations`, `lat.md/compliance-trade.md`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/information-programs.md#Programs`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`, root `README.md`.
