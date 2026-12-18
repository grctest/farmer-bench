# Stage 6 - Settlement

Evidence: **source-verified** from current `src/`. No runtime probe was run.

## What works (source-verified)

- **Stand path:** the hail quality factor is one channel of the daily quality
  product, and `cumulativeQuality` carries it into `biologicalYield` and the
  graded lot at harvest (`crop-completion-harvest.ts` ~676-689,
  `harvest.ts#harvestGrade`). The stand records `hailDamagePct`
  (`agronomy.ts` ~1974-1976), and the harvest lot carries the resulting
  grade/moisture.
- **Kill path:** a hail-killed stand stamps `stage: 'failed'`,
  `deathCause: 'hail'` and `cumulativeQuality <= 0.02` (`agronomy.ts`
  ~1922-1936), so it stops accruing and is valued at ~0.
- **Insurance:** indemnity for a hail-caused shortfall settles through the
  year-end insurance pass against APH x coverage with the harvest audited
  (`finance/insurance-night.ts#insuranceSettlementNight`), and hail is eligible
  for prevented-planting claims (`insurance-engine.ts` ~96-105).

## Gaps for an agent

- **Grid quality is a per-day snapshot applied as a season factor** (H1).
  `qDay` is closed and its accumulators are zeroed every Night
  (`grid-tick.ts` ~1433-1469), the persisted value is overwritten each Night
  (~1733-1740) and dropped when the field has no cropped stand (~1755-1766);
  cells that are not dirty keep their older close, so `qDay` is a mixed
  last-close map, not a season product. Harvest, flower
  harvest and NAV all multiply the latest snapshot
  (`crop-completion-harvest.ts` ~658-674, `crop-completion.ts` ~1429-1445,
  `realism/zone-nav.ts` ~34-64). Hail damage is therefore discarded as soon as
  any later dirty day closes, even though hail dirtied every chunk on its day
  (`grid-tick.ts` ~1813).
- **Zoned harvest never applies the grid factor** (H4):
  `crop-zone-commit.ts#settleZonedHarvest` has no `gridQualityFactorFor` call,
  so a zone-planted crop loses nothing from grid hail (and nothing from stand
  hail, stage 4).
- **Flower grading over-reads hail damage** (H2): `crop-quality.ts` ~925-926
  multiplies the percent value by 100 before `flower-quality.ts` ~93-97 divides
  by 100 and clamps, so any damage above 1% saturates the physical penalty.
- **Field-specific hail loss is not itemised on the settlement/claim readouts**
  beyond the stand percentage (historical, still true); the agent cannot
  reconcile a claim to swath-hit fields (Low).
- **The background share books loss on untouched fields** (H3), which masks the
  real hit field in a claim review.

## Verdict

**Functional through the stand channel**: per-field hail damage reaches
bushels, revenue and claims. The grid channel (the only per-cell spatial one)
is a snapshot that usually washes out, and zoned harvest bypasses it.
