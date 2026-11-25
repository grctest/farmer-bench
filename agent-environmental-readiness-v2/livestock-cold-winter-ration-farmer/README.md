# Audit index — livestock-cold-winter-ration farmer

**Verdict: Partially ready.** Cold-uplift demand, winter hay/silage, the 1.5× bedding peak, wind-chill danger and housing placement are all wired into the live tick and reachable with real weather; the loop still lacks a winter-prep NAV counterfactual, and several auxiliary seams (silage quality, ruminant bedding shortfall, cover helper) are advisory or dead.

**Lens:** cold winter and wind-chill; winter rations, bedding and housing only (newborn brooders, heat load, pasture rotation and crop irrigation out of scope except where winter changes them).

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Cold uplift](stage-2-cold-uplift.md)
- [Stage 3 — Winter ration and housing](stage-3-winter-ration-and-housing.md)
- [Stage 4 — Bedding](stage-4-bedding.md)
- [Stage 5 — Wind-chill danger](stage-5-wind-chill-danger.md)
- [Stage 6 — Reserves and mortality](stage-6-reserves-and-mortality.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Key docs and symbols

- Design: `lat.md/livestock-systems.md` (Nutrition, Housing), `lat.md/community-welfare.md` (Housing and pasture), `lat.md/nutrient-herd-detail.md` (Reserves and mortality), `lat.md/weather.md` (Daily weather), `lat.md/tool-domains.md`/`lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/scoring.md`.
- Source: `src/farmbench/engine/grazing.ts#RUMINANT_COLD_UPLIFT`/`#winterRationForHousing`/`#WINTER_BEDDING_MULTIPLIER`, `src/farmbench/engine/livestock-depth.ts#coldStressIndex`/`#stressIsDangerous`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-reserves.ts#dailyMortality`/`#reserveCoverageDays`, `src/farmbench/tools/registry/field-work.ts#get_winter_ration`, `src/farmbench/tools/registry/housing.ts#moveHerd`.

## What works

- Fixed-seed probe: tMin <0 on ~115 days/year; `coldStressIndex` with real wind crosses the −12 °C danger threshold on 45–61 days/year (min wind chill −19 °C), so cold danger is reachable.
- Cold uplifts (+12% ruminant, +20% monogastric) are applied in `winterRationForHousing` and consumed by the Night tick (`livestock-tick.ts:761-814`) with real inventory debit through `topUpWinterReserve`.
- The 1.5× winter bedding peak is now consumed for all herds (`livestock.ts:363-433`) — previously dead data.
- Wind-chill helpers are now NWS-correct and live in the tick (`livestock-tick.ts:177-196`) and observation (`observe-views.ts:1354-1363`).
- `move_herd` now reconciles `housing`, `shelterKind` and capacity with one write (`tools/registry/housing.ts:291-316`), and `get_winter_ration` exposes the full WinterRation with enabling tools (`field-work.ts:1251-1304`).

## What is broken / missing

1. No winter-ration/housing NAV counterfactual or driver; seed 1 remains unprofitable.
2. Bedding shortfall health penalty applies only to poultry (`livestock-tick.ts:288-292`), so ruminant winter bedding is a cost with no consequence.
3. `silageQuality` reaches only the `get_winter_ration` read, not the live tick, so poor silage cannot raise production demand.
4. `reserveCoverageDaysForHerd` still has no callers (documented cover projection is dead).
5. The ≤−15/−20 °C thermal-mortality bands are unreachable in year 0 on seeds 1–3 (min tMin −9.5…−11.3 °C).
