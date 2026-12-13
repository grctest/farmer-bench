# Stage 5 - Late dryness and shatter

Does late-season dry weather produce a shatter loss that reduces standing crop before
harvest?

**Status: partially. Shatter is priced at harvest as a delay/moisture penalty, not as a
standing-crop loss (H-5).**

## Source trace

- `src/farmbench/engine/timing-curves.ts#shatterLossFactor(moisturePct, daysDelayed)`:
  returns 1 when `daysDelayed === 0`; otherwise
  `max(0, 1 - daysDelayed * (0.004 + dryness * 0.01))` with
  `dryness = max(0, 20 - moisturePct) / 20`.
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` computes
  `daysDelayed = crop-completion.ts#harvestDelayDays(stand, clock)` (days past
  maturity), estimates harvest moisture, applies `moistureCoupledHarvestLossPct`
  with dry shatter disabled (`dryShatterMoisturePct: 0`) and then the calibrated
  shatter factor: the soybean-specific `soybeanShatterBushelsPerAcre` path (0.5 floor)
  or `shatterLossFactor` for everything else. The two are exclusive, so there is no
  double count.
- `src/farmbench/engine/observe-views.ts` projects the same factor into the harvest
  outlook.
- Alerts: canola and dry-bean shatter deadlines in `observe-alerts.ts` name the exact
  crop-specific risk and the `harvest_field` remedy.

## What works

- Dryness does increase loss: lower moisture raises `dryness`, and a longer delay
  multiplies it. The factor flows into `harvestedYield` and the lot.
- The projection and the settlement call the same helper, so the outlook cannot
  disagree with the harvest.

## Gap (H-5)

Because the factor is exactly 1 at zero delay, a stand that is harvested on the first
mature day loses nothing even in extremely dry weather. The standing crop is not
decremented day by day; the loss is a harvest-timing penalty. The prompt asks whether
late dryness reduces standing crop before harvest - it does not, unless the agent
delays.

## Verdict

The shatter economics are real for a delayed harvest. If standing-crop shatter is
intended, it must accrue daily (H-5).
