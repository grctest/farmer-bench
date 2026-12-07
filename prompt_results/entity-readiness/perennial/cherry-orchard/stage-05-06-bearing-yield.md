# Stages 5–6: Multi-year maturation / bearing gate and yield-factor mechanics

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified** unless labelled.

## Stage 5 — Bearing gate and 365-day honesty

### Evidence matrix

| Item | Detail | Source symbol (file:line) |
|---|---|---|
| tool | `harvest_perennial_block`, phase `M/A/E` | `src/farmbench/tools/registry/perennial-blocks.ts:334-374` |
| age formula | `age = yearIndex − establishedYearIndex + 1` | `perennial-blocks.ts:863` |
| bearing gate | `age < bearingAgeYears` → `NOT_BEARING` (cherry 5) | `perennial-blocks.ts:864`; profile `141` |
| same-year guard | established this year and `day <= establishedDay` → `NOT_BEARING` | `perennial-blocks.ts:865-870` |
| double-harvest guard | existing non-advisory, non-skipped record → `ALREADY_HARVESTED` | `perennial-blocks.ts:873-882` |
| duplicate lot guard | `FRUIT-<fieldId>-<year>` already in inventory → `DUPLICATE_LOT` | `perennial-blocks.ts:883-886` |
| honesty disclosure | `noMonetizationPath: bearingAgeYears > 1`, `inHorizonSaleOutlet: null` | `registry/perennial-blocks.ts:495-497` |
| payback alert | `perennial:<field>:payback` | `observe-alerts.ts:1007-1035` |

### Trace and result
For cherry, `bearingAgeYears = 5`. An agent can only reach a bearing year after four completed
year boundaries, so **no cherry fruit lot can be minted inside a single 365-day run**. The failure
is specific and non-destructive (`NOT_BEARING`), and the tools disclose it in advance through
`get_perennial_profiles` and the payback alert. This is the intended capital/NAV play, not a fake
harvest. It is honest but economically non-productive in-year.

### Gap (CH-C, Low)
The gate is year-index based. Except in the establishment year, `establishedDay` is ignored, so a
block established on day 300 of year 0 is treated as bearing on day 1 of year 4 (≈4.2 elapsed
years, not 5). The prompt's stated formula is satisfied, but "strict five-year" is approximate.

## Stage 6 — Yield-factor mechanics

### Evidence matrix

| Term | Formula | Source symbol (file:line) |
|---|---|---|
| base | `0.25 + age/(bearingAgeYears×1.5)` | `perennial-blocks.ts:1284-1285` |
| unpruned | `×0.85` | `perennial-blocks.ts:1286` |
| overload | `×(1 − min(0.25,(load−target)×0.005))` | `perennial-blocks.ts:1287-1290` |
| winter injury | `×(1 − min(0.5, frostInjuryPct/100))` | `perennial-blocks.ts:1293-1296` |
| stand disease | `×perennialBlockHealthFactor(health01)` | `perennial-blocks.ts:1299`; `crop-quality.ts:2534` |
| biennial | `×(1 − biennialStrength)` iff `last > mean` over non-advisory, non-skipped | `perennial-blocks.ts:1300-1308` |
| noise | `×(0.97 + noise×0.03)` | `perennial-blocks.ts:1309-1316` |
| clamp/round | `[0.6,1.2]`, 1e-3 | `perennial-blocks.ts:1317` |
| settlement consumer | `harvestBlock` → `quantityLb`, grade | `perennial-blocks.ts:887-907` |
| agronomy caller | annual-stand yield path | `agronomy.ts:1763`; Night stamp `2075-2081` |

Trace: every term is computed from persisted block state (load, prune stamp, injury, disease,
history) and the same function both sets the harvest quantity/grade and the history score, so
settlement cannot use a caller label. `biennialStrength` for cherry is 0.1 (`perennial-blocks.ts:142`).

**Gap (CH-A, Medium, repeated here for the yield profile):** `chillHours` is the only profile field
with no consumer; the yield factor never reads it.

**Stages 5–6 verdict: functional; economic in-year result is none for cherry, by design.**
