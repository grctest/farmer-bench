# Gate 3 — Progressive and bounded

**Verdict: Pass with one caveat (source-verified).** Degradation is derived from persisted age, pruned state, load, frost and history, and is clamped before settlement. The closure/limits are explicit; the caveat is that a skipped thinning has no progression (F-04).

## Formula and bounds (`perennialBlockFactor`, `src/farmbench/engine/perennial-blocks.ts:1465`)

```
age      = max(1, yearIndex - establishedYearIndex + 1)
factor   = 0.25 + age / (bearingAgeYears * 1.5)          # strawberry: 0.9167 at age 1
if unpruned this season:        factor *= 0.85
if load > 75:                   factor *= 1 - min(0.25, (load - 75) * 0.005)
if frostInjuryPct > 0:          factor *= 1 - min(0.5, frostInjuryPct / 100)
disease:                        factor *= 0.85 + 0.15 * (1 - diseasePressurePct/100)   # 0.85..1.0
biennial (history >= 2 real):   if last > mean: factor *= 1 - 0.05
noise:                          factor *= 0.97 + uniform(seed,'agronomy.yield_noise',day,phase,0) * 0.03
return round(clamp(0.6, 1.2, factor) * 1000) / 1000
```

- Hard floor 0.6, ceiling 1.2; rounded to 3 decimals before yield settlement.
- Missed prune is a fixed 15% step, not unbounded.
- Overload penalty is linear at 0.5% per point above 75, capped at 25% at load 125 (i.e. ≥ 100 the cap is reached).
- Frost injury comes from `blockWinterInjuryPctForCold`: `max(1, min(100, round(deficitC * 25)))`; a 2 °C deficit caps injury at 50% factor drag through `min(0.5, injuryPct/100)`.
- Biennial is a fixed 5% (`biennialStrength: 0.05`) and only applies when at least two real history rows exist before the current harvest; skipped/advisory rows are filtered out.
- Age term: strawberry reaches `0.9167` at age 1 and grows with age; the 1.2 ceiling caps older blocks.

## Integer settlement

- `quantityLb = max(1, round(acres * 14000 * factor * trainingYieldFactor))`
- `grade` thresholds 0.85 / 0.70; grade factors 1 / 0.85 / 0.65.
- `unhaircut = round(quantityLb * 110 * gradeFactor)`; `valueCents = max(1, round(unhaircut * (1 - 50/100)))`.
- All values pass through `Math.round`; no fractional cents enter the ledger.

## No arbitrary reset

- Care stamps are season-scoped (`careSeasonStartYear`), so a day-10 prune after a day-355 prune of the same dormant season is refused (`PRECONDITION_FAILED`).
- `yieldHistory` is bounded to `MAX_BLOCK_YIELD_HISTORY = 4` by `boundedYieldHistory`, which drops skipped rows first.
- Provisional haircut is constant (register tolerance 50), never caller-supplied.

## Caveat

- The overload branch requires `cropLoadPct > 75`; because establishment writes the target (75) and nothing drifts it, an unthinned block never enters the penalty branch (F-04). The mechanic is progressive **once** an overloaded load exists.

**Evidence:** source-verified.
