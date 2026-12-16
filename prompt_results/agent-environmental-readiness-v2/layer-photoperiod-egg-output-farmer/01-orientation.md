# Stage 1 — Orientation

Question: does the flock readout expose light hours, lay multiplier and molt state before production is counted?

## What works

- **source-verified** the poultry batch record carries `photoperiodHours`, `phase`, `moltCount` and `shellQualityPct`, and `poultryFlockObservation` (`src/farmbench/engine/poultry.ts:996`) projects the flock with a light-below-stimulatory warning and next actions (`poultryNextActions`), which the observation merges into alerts.
- **source-verified** `manage_poultry action=status` reports the batch list, and the `get_herd_status` detail includes poultry batches.
- **source-verified** `STIMULATORY_LIGHT_HOURS` is 14 and the minimum is `LAY_LIGHT_HOURS_MIN` (8), so the target is published.

## Gaps

- The effective lay multiplier (light × shell × age) is not shown; the agent sees hours and a warning, but not the expected egg rate.
- Molt state is a count, not a remaining-recovery clock on the readout.

## Fix

- `src/farmbench/engine/poultry.ts#poultryFlockObservation`: publish `layMultiplier`, its three factors, and `moltRecoveryDaysRemaining`.
