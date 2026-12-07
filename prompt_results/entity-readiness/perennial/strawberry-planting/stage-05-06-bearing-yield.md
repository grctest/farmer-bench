# Stages 5–6: bearing gate and yield-factor mechanics

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified**.

## Stage 5 — Bearing gate (strawberry: in-year)

| Item | Detail | Source (file:line) |
|---|---|---|
| tool | `harvest_perennial_block`, `M/A/E` | `registry/perennial-blocks.ts:334-374` |
| age | `yearIndex − establishedYearIndex + 1` | `perennial-blocks.ts:863` |
| gate | `age < bearingAgeYears` → `NOT_BEARING` (strawberry 1) | `:864`; profile `:162` |
| same-year guard | established this year and `day <= establishedDay` → `NOT_BEARING` | `:865-870` |
| double harvest | non-advisory, non-skipped record → `ALREADY_HARVESTED` | `:873-882` |
| duplicate lot | `FRUIT-<field>-<year>` exists → `DUPLICATE_LOT` | `:883-886` |
| honesty | `noMonetizationPath:false`, `inHorizonSaleOutlet:'sell_perennial_fruit'` | `registry/perennial-blocks.ts:495-497` |

Trace and result: with `bearingAgeYears = 1`, a strawberry block established on day D can be
harvested later in the same year (`age = 1`), so it is the one perennial that can realise revenue in
a 365-day run. The same-year guard prevents harvesting on/before the establishment day. This is
honest about the horizon, but the economics rest on the provisional band (ST-01).

## Stage 6 — Yield-factor mechanics

| Term | Formula | Source (file:line) |
|---|---|---|
| base | `0.25 + age/(bearingAgeYears×1.5)` | `:1284-1285` |
| unpruned | `×0.85` | `:1286` |
| overload | `×(1 − min(0.25,(load−target)×0.005))` | `:1287-1290` |
| winter injury | `×(1 − min(0.5,injury/100))` | `:1293-1296` |
| disease | `×perennialBlockHealthFactor(health01)` | `:1299`; `crop-quality.ts:2534` |
| biennial | `×(1 − 0.05)` iff `last > mean` over non-advisory, non-skipped | `:1300-1308`; profile `:163` |
| noise | `×(0.97 + noise×0.03)` | `:1309-1316` |
| clamp | `[0.6,1.2]`, 1e-3 | `:1317` |
| consumers | `harvestBlock`; `agronomy.ts:1763` | `:887-907` |

Every term is from persisted block state; the same function produces the lot size/grade and the
history score. For a one-year-old strawberry block the base is `0.25 + 1/1.5 ≈ 0.917`, rising to the
1.2 clamp in later years. **ST-A** (dead `chillHours`) applies here too.

**Stages 5–6 verdict: functional; the in-year sale is real but economically provisional (ST-01).**
