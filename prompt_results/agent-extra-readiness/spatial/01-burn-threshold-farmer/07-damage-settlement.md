# Stage 7 — Damage settlement

Question: does a burned or spray-damaged cell reduce `qDayRollup` quality, yield or NAV in the same seeded run?

## The chain that does work

```
fertilise_field (zone Z-01)
  -> crop-zone-commit.applyFertilizerToZones     (zone soil +188 kg/ha N, probe 4)
  -> writeZonePlots -> queueZoneRasterDeltas     (per-cell N delta for the zone strip)
  -> grid tick applyZoneCommitDeltas             (cells updated)
  -> nutrientCellTick -> burnFactorsForSoil      (per-cell burn factor)
  -> accumulateQualityTick -> closeDayCell       (Night only: q_day = Π Qc^sc)
  -> qDayRollup                                  (zone mean, acres-weighted field mean)
  -> state.gridQuality.fields[fieldId].{qDay,qDayByZone,burn}
```

Probe 4 shows the observable effect at the end of this chain:

| | before pass | after Night close |
|---|---|---|
| Z-01 qDay | 0.9705 | **0.9068** |
| Z-02 qDay | 0.9705 | 0.9693 |
| Z-01 burn | — | 81,000/81,000 cells, worstFactor 0.706 |
| Z-02 burn | — | 0/80,800 cells, worstFactor 1 |

So the burn is real and flows into the rolled-up quality.

## Where does `gridQuality` go from there?

`gridQualityFactorFor(state, fieldId, zoneId?)` (`spatial/grid-tick.ts:280`) returns `state.gridQuality.fields[fieldId].qDay` (or the zone row). Its callers:

| Caller | Live in `realism_v1`? | Effect |
|---|---|---|
| `realism/zone-nav.ts:34` (`zoneCropValues`) ← `scoring.ts:1586` | **Yes** — every scored snapshot | multiplies the growing-crop book value of each zone stand by its zone `qDay` (burn lowers NAV) |
| `crop-completion.ts:1434` | No (whole-field flower cut) | multiplies `cumulativeQuality` / `biologicalYieldPerAcre` |
| `crop-completion-harvest.ts:735` | **No** on zoned fields — the whole-field harvest path is skipped when `deGated && deZoned` (`scheduler/index.ts:2694`) | would multiply harvest yield + quality |
| `observe-views.ts:4306` (`harvestExplainView`) | Yes | silently scales the settlement explain numbers |

### The gap: zoned harvest never applies the grid factor

`settleZonedHarvest` (`crop-zone-commit.ts:395`) and the `harvest` branch of `applyZoneDECommit` (`crop-zone-commit.ts:1360`) contain **no** `gridQualityFactorFor`/`gridQuality` reference (`rg gridQuality crop-zone-commit.ts` returns nothing). Their quality comes from `zone.cropStand.cumulativeQuality`, which the agronomy system updates per zone from `phQualityFactor(zoneSoil.ph)` only (`agronomy.ts:2343`) — not from the zone's nutrient burn.

Consequence on the only ruleset that has a grid (`realism_v1`, every field is zoned):

- A burn lowers the **growing-crop NAV** (through `zoneCropValues`) for as long as `qDay` stays low.
- A burn does **not** reduce the **harvested lot's yield or grade** — the harvested lot is settled from the stand's cumulative quality, which is blind to the per-cell burn.
- The whole-field harvest path that *does* consume `gridQualityFactorFor` is unreachable for zoned fields, so the grid factor there is effectively dead in `realism_v1`.

### The second qualification: only the last Night's qDay is kept

`state.gridQuality.fields[fieldId]` is overwritten at every Night close (`grid-tick.ts:1741`). There is no season accumulator. So:

- NAV at a Day-N snapshot reflects only Night N's `qDay`.
- Any harvest path that did use `gridQualityFactorFor` would use the last Night's `qDay` (the day before harvest), not an integrated season burn.
- A spring burn that the crop has since taken up (soil N falls back below 1.4× demand) leaves no trace on the last Night's `qDay`: the burn becomes **cosmetic** at harvest time.

The scalar path integrates quality daily into `cropStand.cumulativeQuality` (`agronomy.ts:2050`); the grid qDay does not.

### Spray damage

`sprayDepositCell` (`spatial/kernels.ts:206`) writes `layers.damage01`, and the grid tick folds it into `physicalQuality = (1 - 0.5*hail) * (1 - damage01)` (`grid-tick.ts:1163`), so a spray over-rate reaches `qDay`'s physical channel. On the zone scalar path `applySprayToZones` sets `zone.sprayDamage` and the agronomy Night pass decays it (`agronomy.ts:2375`). Both have the same settlement gaps as above (spray damage does not reach zoned harvest settlement through the grid factor).

## Verdict for this stage

Burn reaches rolled-up quality and **NAV** (growing-crop book value) on the same seeded run. It does **not** reach zoned harvest yield/grade, because the only harvest caller of the grid factor is the whole-field path that `realism_v1` never takes, and because only the last Night's `qDay` is retained (finding **F2** and **F7**).
