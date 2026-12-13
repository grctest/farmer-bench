# Stage 1 - Orientation

Does the flock readout expose light hours, lay multiplier and molt state before production
is counted?

**Verdict: PARTIAL.** Light hours and molt state are exposed, and the herd-status multiplier
is correct. The `manage_poultry status` multiplier is age-blind, and the flock view reports
one batch rather than the bird-weighted flock.

## What is exposed

- `poultryFlockObservation` (`src/farmbench/engine/poultry.ts`, lines 999-1053) returns
  `registered`, `photoperiodHours`, `daysToMolt`, `moltRecoveryRemaining` and
  `enablingAction` (`manage_poultry action=light|molt|status`).
- Herd status (`src/farmbench/engine/observe-alerts.ts`, lines 3676-3705) publishes
  `eggLay.uncollectedEggs`, `eggLay.layingHead`, `eggLay.layMultiplier` from
  `layerProductionFactor(herd, clock)` - the same helper the production tick uses - plus
  the flock block.
- `manage_poultry action=status` (`src/farmbench/tools/registry/poultry.ts`, lines
  245-271) lists each batch with `photoperiodHours`, `shellQualityPct` and
  `layMultiplier: layerLayMultiplier(batch)`.

## What is wrong

- **Age-blind status multiplier.** `layerLayMultiplier(batch)` is called without a clock
  (`registry/poultry.ts`, line 265), so `layerAgeFactor` returns 1
  (`poultry.ts`, lines 662-672). Herd status passes the clock and can show a different
  number for the same batch; a pullet just entering lay should be near 0.85 and an old
  flock tapers to 0.6. Two readouts disagree (LPE-02).
- **Single-batch flock view.** `poultryFlockObservation` takes the first laying batch (or
  first rearing batch) and reports its light hours and molt state as if it were the whole
  flock (`poultry.ts`, lines 1009-1012), while production is bird-weighted across every
  laying batch (`layerProductionFactor`, lines 692-712). With multiple cohorts the readout
  can be wrong (LPE-03).
- The lay multiplier is not in `poultryFlockObservation`; the agent has to read herd status
  instead.

## References

- Design intent: `lat.md/livestock.md#Poultry lifecycle and hatchery`.
- Source: `src/farmbench/engine/poultry.ts#poultryFlockObservation`,
  `src/farmbench/engine/poultry.ts#layerProductionFactor`.
