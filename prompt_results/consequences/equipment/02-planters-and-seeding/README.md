# Consequence audit - planters and seeding

Source-first audit of neglected, delayed, miscalibrated, misconfigured,
contaminated or broken planting equipment.

## Scope

- `planter_8row` - T1, tractor mount, 75 hp, 6.1 m, 5 ac/h, 2,800 kg. Opening fleet, condition 65.
- `planter_16row` - T2, tractor mount, 150 hp, 12.2 m, 9 ac/h, 4,500 kg, 21-day lead. Not opening.
- `potato_planter_4row` - T2, tractor mount, 150 hp, 3 m, 3 ac/h, crop scope `potato`, 28-day lead. Not opening.

Coupling assets: `utility_tractor_75` (opening), `row_crop_tractor_150`
(opening), `row_crop_tractor_300` (not opening), lime-capable spreader.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`, `3` specified, not executed |
| Ruleset | `standard` declared; `run-config.ts#resolveRunConfig` resolves `realism_v1` |
| Opening scenario | canonical `standard` |
| Observability | `full` |
| Livestock detail | `herd` declared; `individual` resolved |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for stand carry-over |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none - no prior equipment audit).

## Overall verdict

**Partially functional.**

- Technical support: strong. Planting is gated by window/frost/crusting,
  seed-lot contamination is stamped and consumed, an overdue planter thins the
  stand and lowers seed quality, wrong plates and down-force are priced, and
  breakdowns pause the order through either the planter or its tractor.
- Economic result: input-heavy; a miscalibrated pass costs yield and seed.

## Top findings

1. **Medium** - the planter calibration debit is read at *completion* time
   (`crop-completion.ts` ~880-914), so calibrating after the pass but before
   settlement retroactively removes the population and emergence penalty.
2. **Medium** - partially contaminated seed is still plantable
   (`seedLotExitGate` returns `SEED_MAX_DOCKAGE` with a dock factor); the dock
   is applied to establishment but no public tool path was found that disposes
   of a contaminated lot, so the only exits are plant at a haircut or hold.
3. **Low** - the `PLANTER_UNCALIBRATED` notice id is per order per day; the
   same planter on two orders the same day emits two notices, while the
   population penalty itself is applied per completion - no double-charge, but
   noisy.

## Coverage caveats

Runtime not re-probed. The 16-row and potato planters are acquisition-gated
(21/28-day lead), so their chains were audited from the same shared seams plus
their catalog rows, not from an executed run.
